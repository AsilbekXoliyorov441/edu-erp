import { useEffect } from 'react'
import { toast } from 'sonner'
import { useQuery } from 'convex/react'
import { api } from '@convex/_generated/api'
import { useAuthStore } from '@/entities/session/model/store'
import { usePdpWatchStore } from './model'

function PdpSyncToast({ lessonId }) {
  const token = useAuthStore((s) => s.token)
  const done = usePdpWatchStore((s) => s.done)
  const sync = useQuery(api.pdpSync.forLesson, token ? { token, lessonId } : 'skip')

  useEffect(() => {
    if (sync === undefined) return
    const id = `pdp-${lessonId}`
    if (sync === null) {
      toast.dismiss(id)
      done(lessonId)
    } else if (sync.status === 'pending') {
      toast.loading(sync.message || "PDP'ga yuborilmoqda…", { id })
    } else {
      if (sync.status === 'error') toast.error(sync.message || 'PDP xatosi', { id, duration: 20000 })
      else toast.success(sync.message || 'PDP: tayyor', { id, duration: 10000 })
      done(lessonId)
    }
  }, [sync, lessonId, done])

  return null
}

/** Mounted once in the app; renders nothing, only drives the PDP status toasts. */
export function PdpSyncToasts() {
  const lessonIds = usePdpWatchStore((s) => s.lessonIds)
  return lessonIds.map((id) => <PdpSyncToast key={id} lessonId={id} />)
}
