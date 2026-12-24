// Alarme do descanso. Usa Web Audio (som DO APP, no canal de mídia — sai no fone
// de ouvido/alto-falante conforme o volume de mídia), e não o som de notificação.
//
// Navegadores só liberam áudio depois de um toque do usuário. Por isso `unlockAudio()`
// é chamado quando o descanso INICIA (que acontece num toque no botão "✓ Série").

import { Capacitor, registerPlugin } from '@capacitor/core'

let ctx: AudioContext | null = null

// No app Android (Capacitor) a notificação com contagem regressiva, o alarme e a vibração
// são feitos por código nativo (RestTimerPlugin.java), que funciona com a tela bloqueada.
// No navegador/PWA continuamos usando Web Audio + notificação do Service Worker.
export const isNative = Capacitor.isNativePlatform()

interface RestTimerNative {
  start(options: { endsAt: number }): Promise<void>
  stop(): Promise<void>
}
const Native = registerPlugin<RestTimerNative>('RestTimer')

export function nativeStartRest(endsAt: number) {
  if (isNative) Native.start({ endsAt }).catch(() => {})
}

export function nativeStopRest() {
  if (isNative) Native.stop().catch(() => {})
}

function getCtx(): AudioContext | null {
  if (ctx) return ctx
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  ctx = new Ctor()
  return ctx
}

/** Chamar dentro de um clique/toque para liberar o áudio mais tarde. */
export function unlockAudio() {
  try {
    void getCtx()?.resume()
  } catch {
    /* sem áudio disponível: segue só com vibração */
  }
}

/** Toca 3 bipes curtos. */
export function playAlarm() {
  try {
    const c = getCtx()
    if (!c) return
    void c.resume()
    const t0 = c.currentTime
    for (let i = 0; i < 3; i++) {
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = 'sine'
      osc.frequency.value = 880
      const start = t0 + i * 0.35
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.6, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25)
      osc.connect(gain).connect(c.destination)
      osc.start(start)
      osc.stop(start + 0.3)
    }
  } catch {
    /* ignora */
  }
}

/** Mostra/atualiza a notificação do descanso (via Service Worker, funciona no Android PWA). */
export async function showRestNotification(title: string, body: string) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return
    const reg = await navigator.serviceWorker?.getRegistration()
    await reg?.showNotification(title, {
      body,
      tag: 'rest-timer',
      silent: true, // sem som de notificação: o som é do app
      icon: `${import.meta.env.BASE_URL}icon-192.png`,
    })
  } catch {
    /* ignora */
  }
}

export async function clearRestNotification() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    const list = (await reg?.getNotifications({ tag: 'rest-timer' })) ?? []
    list.forEach((n) => n.close())
  } catch {
    /* ignora */
  }
}

export function askNotificationPermission() {
  try {
    if ('Notification' in window && Notification.permission === 'default') {
      void Notification.requestPermission()
    }
  } catch {
    /* ignora */
  }
}

