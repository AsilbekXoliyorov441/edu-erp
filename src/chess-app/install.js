import { useSyncExternalStore } from 'react'

/* The browser's "install this app" offer, kept until the user taps our install button. */
let deferred = null
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e
    emit()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    emit()
  })
}

const standalone = () => typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true)
const ios = () => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)

/** 'installed' | 'prompt' (we can show the install dialog) | 'ios' (show Share → Add to Home) | 'none' */
function snapshot() {
  if (standalone()) return 'installed'
  if (deferred) return 'prompt'
  if (ios()) return 'ios'
  return 'none'
}

export function useInstall() {
  const state = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    snapshot,
    () => 'none',
  )
  const install = async () => {
    if (!deferred) return
    deferred.prompt()
    await deferred.userChoice.catch(() => {})
    deferred = null
    emit()
  }
  return { state, install }
}
