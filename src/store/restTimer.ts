import { create } from 'zustand'
import { askNotificationPermission, nativeStartRest, nativeStopRest, unlockAudio } from '../lib/alarm'

// ZUSTAND: estado global minúsculo. `create` devolve um "hook" (useRestTimer) que
// qualquer componente pode usar; quando o estado muda, só quem o lê é redesenhado.
//
// Guardamos o INSTANTE em que o descanso termina (endsAt), e não "segundos restantes".
// Assim o cronômetro continua certo mesmo se a tela do celular apagar por um tempo.
interface RestTimerState {
  endsAt: number | null
  /** Duração padrão escolhida, em segundos. */
  duration: number
  start: (seconds?: number) => void
  stop: () => void
  setDuration: (seconds: number) => void
}

const DEFAULT_DURATION = 120
const STORAGE_KEY = 'restDuration'

/** Lê a duração escolhida da última vez (sobrevive a recarregar a página). */
function loadDuration(): number {
  try {
    const v = Number(localStorage.getItem(STORAGE_KEY))
    return v > 0 ? v : DEFAULT_DURATION
  } catch {
    return DEFAULT_DURATION
  }
}

function saveDuration(seconds: number) {
  try {
    localStorage.setItem(STORAGE_KEY, String(seconds))
  } catch {
    /* ignora */
  }
}

export const useRestTimer = create<RestTimerState>((set, get) => ({
  endsAt: null,
  duration: loadDuration(),
  start: (seconds) => {
    // start() roda dentro de um toque do usuário: momento certo para liberar áudio/notificações.
    unlockAudio()
    askNotificationPermission()
    const total = seconds ?? get().duration
    const endsAt = Date.now() + total * 1000
    set({ endsAt, duration: total })
    nativeStartRest(endsAt) // no app Android: notificação + alarme nativos (reagenda se já havia um)
  },
  stop: () => {
    set({ endsAt: null })
    nativeStopRest()
  },
  setDuration: (seconds) => {
    saveDuration(seconds)
    set({ duration: seconds })
  },
}))
