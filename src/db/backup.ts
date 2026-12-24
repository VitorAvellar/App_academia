import type { AcademiaDB } from './db'
import { db as defaultDb } from './db'
import type { Exercise, SetLog, WorkoutSession, WorkoutTemplate } from './types'

/**
 * Formato do arquivo de backup (.json).
 * Inclui apenas exercícios `custom` (os da wger já vêm no próprio app),
 * além de todas as fichas, sessões de treino e séries registradas.
 */
export interface BackupPayload {
  version: 1
  exportedAt: string
  /**
   * Tabela de tradução id local -> wgerUuid dos exercícios do catálogo.
   * Cada instalação do app gera ids locais DIFERENTES para os exercícios da wger; o
   * `wgerUuid` é o que é igual em todo lugar. Na importação usamos isso para religar
   * fichas, treinos e séries aos exercícios certos do aparelho novo.
   */
  wgerRefs?: { id: string; wgerUuid: string }[]
  customExercises: Exercise[]
  templates: WorkoutTemplate[]
  sessions: WorkoutSession[]
  setLogs: SetLog[]
}

/** Gera o objeto de backup pronto para salvar como JSON. */
export async function exportBackup(database: AcademiaDB = defaultDb): Promise<BackupPayload> {
  const [customExercises, wgerExercises, templates, sessions, setLogs] = await Promise.all([
    database.exercises.where('source').equals('custom').toArray(),
    database.exercises.where('source').equals('wger').toArray(),
    database.templates.toArray(),
    database.sessions.toArray(),
    database.setLogs.toArray(),
  ])

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    wgerRefs: wgerExercises
      .filter((e) => e.wgerUuid)
      .map((e) => ({ id: e.id, wgerUuid: e.wgerUuid as string })),
    customExercises,
    templates,
    sessions,
    setLogs,
  }
}

/**
 * Restaura um backup JSON fazendo MERGE (`bulkPut`):
 * - se um item com o mesmo `id` já existir, é atualizado;
 * - itens novos são adicionados;
 * - nada do catálogo wger é apagado.
 */
export async function importBackup(
  rawJson: string,
  database: AcademiaDB = defaultDb,
): Promise<{ exercises: number; templates: number; sessions: number; setLogs: number }> {
  let parsed: Partial<BackupPayload>
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    throw new Error('Arquivo JSON inválido.')
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !Array.isArray(parsed.templates) ||
    !Array.isArray(parsed.sessions) ||
    !Array.isArray(parsed.setLogs)
  ) {
    throw new Error('Formato de backup não reconhecido.')
  }

  const customExercises = Array.isArray(parsed.customExercises)
    ? parsed.customExercises.map((e) => ({ ...e, source: 'custom' as const }))
    : []

  await database.transaction(
    'rw',
    database.exercises,
    database.templates,
    database.sessions,
    database.setLogs,
    async () => {
      // id antigo (do aparelho que gerou o backup) -> id local deste aparelho, via wgerUuid.
      const localByUuid = new Map(
        (await database.exercises.where('source').equals('wger').toArray()).map((e) => [
          e.wgerUuid,
          e.id,
        ]),
      )
      const idMap = new Map<string, string>()
      for (const ref of parsed.wgerRefs ?? []) {
        const local = localByUuid.get(ref.wgerUuid)
        if (local) idMap.set(ref.id, local)
      }
      const fix = (id: string) => idMap.get(id) ?? id

      const templates = parsed.templates!.map((t) => ({
        ...t,
        items: t.items.map((i) => ({ ...i, exerciseId: fix(i.exerciseId) })),
      }))
      const sessions = parsed.sessions!.map((s) => ({
        ...s,
        extraExerciseIds: s.extraExerciseIds?.map(fix),
        skippedExerciseIds: s.skippedExerciseIds?.map(fix),
      }))
      const setLogs = parsed.setLogs!.map((l) => ({ ...l, exerciseId: fix(l.exerciseId) }))

      if (customExercises.length > 0) await database.exercises.bulkPut(customExercises)
      if (templates.length > 0) await database.templates.bulkPut(templates)
      if (sessions.length > 0) await database.sessions.bulkPut(sessions)
      if (setLogs.length > 0) await database.setLogs.bulkPut(setLogs)
    },
  )

  return {
    exercises: customExercises.length,
    templates: parsed.templates.length,
    sessions: parsed.sessions.length,
    setLogs: parsed.setLogs.length,
  }
}

