import { create } from 'zustand'

const KEY = 'chess-piece-theme'

/** Which pieces the boards draw: 'hero' (warriors, animated) or 'classic'. Kept on this device. */
export const usePieceTheme = create((set) => ({
  theme: (typeof localStorage !== 'undefined' && localStorage.getItem(KEY)) || 'hero',
  setTheme: (theme) => {
    localStorage.setItem(KEY, theme)
    set({ theme })
  },
  sound: typeof localStorage === 'undefined' || localStorage.getItem('chess-sound') !== 'off',
  setSound: (on) => {
    localStorage.setItem('chess-sound', on ? 'on' : 'off')
    set({ sound: on })
  },
}))
