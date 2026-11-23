import { create } from 'zustand'
import { toast } from 'sonner'

/** Lessons whose PDP mirror (convex/pdpSync.js) is still running. Lives outside the
 * lesson panel because the panel closes as soon as the lesson is saved. */
export const usePdpWatchStore = create((set) => ({
  lessonIds: [],
  watch: (lessonId) => set((s) => ({ lessonIds: s.lessonIds.includes(lessonId) ? s.lessonIds : [...s.lessonIds, lessonId] })),
  done: (lessonId) => set((s) => ({ lessonIds: s.lessonIds.filter((id) => id !== lessonId) })),
}))

export const watchPdpSync = (lessonId) => {
  toast.loading("PDP'ga yuborilmoqda…", { id: `pdp-${lessonId}` })
  usePdpWatchStore.getState().watch(lessonId)
}

