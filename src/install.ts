import { useSyncExternalStore } from 'react'

/** Instalacja aplikacji (PWA): przeglądarka zgłasza gotowość zdarzeniem, które zachowujemy do kliknięcia. */
interface InstallEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let event: InstallEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  event = e as InstallEvent
  emit()
})
window.addEventListener('appinstalled', () => {
  event = null
  installed = true
  emit()
})

export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

type Mode = 'installed' | 'prompt' | 'ios' | 'manual'
const mode = (): Mode => (installed || isStandalone() ? 'installed' : event ? 'prompt' : isIOS() ? 'ios' : 'manual')

export const useInstall = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    mode,
  )

export async function install(): Promise<boolean> {
  if (!event) return false
  const e = event
  await e.prompt()
  const { outcome } = await e.userChoice
  event = null
  emit()
  return outcome === 'accepted'
}
