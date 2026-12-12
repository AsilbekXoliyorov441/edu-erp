import { create } from 'zustand'
import { themeRepo } from '@/shared/lib/storage/themeRepo'

const DARK = '(prefers-color-scheme: dark)'

/** What is on screen for a choice: `system` follows the device. */
function resolve(choice) {
  if (choice === 'dark' || choice === 'light') return choice
  return typeof window !== 'undefined' && window.matchMedia(DARK).matches ? 'dark' : 'light'
}

function apply(theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.dataset.theme = theme
}

function initialChoice() {
  const stored = themeRepo.get()
  return stored === 'dark' ? 'dark' : stored === 'system' ? 'system' : 'light'
}

/** `choice` is what the person picked (light, dark, system); `theme` is what is shown. */
export const useThemeStore = create((set, get) => {
  if (typeof window !== 'undefined') {
    window.matchMedia(DARK).addEventListener('change', () => {
      if (get().choice !== 'system') return
      const theme = resolve('system')
      apply(theme)
      set({ theme })
    })
  }
  const choice = initialChoice()
  return {
    choice,
    theme: resolve(choice),

    setTheme(next) {
      themeRepo.set(next)
      const theme = resolve(next)
      apply(theme)
      set({ choice: next, theme })
    },

    toggleTheme() {
      get().setTheme(get().theme === 'dark' ? 'light' : 'dark')
    },
  }
})
