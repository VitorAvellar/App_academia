import { useEffect, useState } from 'react'
import { useRestTimer } from '../store/restTimer'
import { formatClock } from '../lib/format'
import { clearRestNotification, isNative, playAlarm, showRestNotification } from '../lib/alarm'

const PRESETS = [60, 90, 120, 180]

/** Barra de descanso fixa acima do menu: mostra a contagem regressiva e avisa no fim. */
export function RestTimer() {
  const { endsAt, duration, start, stop } = useRestTimer()
  const [now, setNow] = useState(() => Date.now())

  // Atualiza o relógio 4x por segundo só enquanto há um descanso rodando.
  useEffect(() => {
    if (!endsAt) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [endsAt])

  const remaining = endsAt ? (endsAt - now) / 1000 : 0
  const finished = endsAt !== null && remaining <= 0

  // PWA no navegador: notificação com o horário de término (o navegador não deixa
  // atualizar o número a cada segundo). No app Android isso é feito pelo código nativo.
  useEffect(() => {
    if (isNative) return
    if (endsAt) {
      const hora = new Date(endsAt).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
      void showRestNotification('Descanso em andamento', `Termina às ${hora}`)
    } else {
      void clearRestNotification()
    }
  }, [endsAt])

  // Ao terminar: vibra, toca o som do app e atualiza a notificação (só no navegador;
  // no app Android o alarme nativo já fez isso, mesmo com a tela bloqueada).
  useEffect(() => {
    if (!finished || isNative) return
    navigator.vibrate?.([200, 100, 200])
    playAlarm()
    void showRestNotification('Descanso terminou!', 'Hora da próxima série 💪')
  }, [finished])

  if (!endsAt) return null

  return (
    <div
      className={`mx-3 mb-2 flex items-center justify-between gap-2 rounded-xl px-4 py-2 shadow-lg ${
        finished ? 'bg-green-600' : 'bg-slate-700'
      }`}
      role="timer"
    >
      <div>
        <div className="text-xs uppercase tracking-wide text-slate-100">
          {finished ? 'Descanso terminou!' : 'Descanso'}
        </div>
        <div className="text-3xl font-bold tabular-nums">{finished ? '0:00' : formatClock(remaining)}</div>
      </div>
      <div className="flex items-center gap-2">
        {/* Ação principal do cronômetro em destaque; as outras ficam discretas. */}
        {!finished && (
          <button
            className="min-h-11 rounded-lg bg-slate-100 px-4 text-sm font-semibold text-slate-900"
            onClick={() => start(Math.round(remaining) + 30)}
          >
            +30s
          </button>
        )}
        <button
          className="min-h-11 rounded-lg bg-slate-900/60 px-3 text-sm"
          onClick={() => start(duration)}
          aria-label="Reiniciar descanso"
        >
          ↻
        </button>
        <button className="min-h-11 min-w-11 rounded-lg bg-slate-900/60 px-3 text-sm" onClick={stop} aria-label="Fechar">
          ✕
        </button>
      </div>
    </div>
  )
}

/** Seletor da duração padrão do descanso (usado na tela de treino). */
export function RestDurationPicker() {
  const { duration, setDuration } = useRestTimer()
  return (
    <div className="flex items-center gap-2 text-sm text-slate-300">
      <span>Descanso:</span>
      {PRESETS.map((s) => (
        <button
          key={s}
          onClick={() => setDuration(s)}
          className={`min-h-11 min-w-12 rounded-full px-3 ${duration === s ? 'bg-green-600 text-white' : 'bg-slate-800'}`}
        >
          {s}s
        </button>
      ))}
    </div>
  )
}
