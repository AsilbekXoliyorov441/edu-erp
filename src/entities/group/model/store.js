import { useQuery, useMutation } from 'convex/react'
import { api } from '@convex/_generated/api'
import { useAuthStore } from '@/entities/session/model/store'
import { mapId } from '@/shared/lib/convex/mapId'

export function useGroupStore(selector) {
  const token = useAuthStore((s) => s.token)
  const raw = useQuery(api.groups.list, token ? { token } : 'skip')
  const items = (raw ?? []).map(mapId)
  const createMutation = useMutation(api.groups.create)
  const updateMutation = useMutation(api.groups.update)
  const removeMutation = useMutation(api.groups.remove)

  return selector({
    items,
    /** False until the first answer arrives: draw a skeleton, not "nothing here". */
    loaded: raw !== undefined,
    /** `fields`: { name, schedule, startTime, endTime, direction } */
    create: (fields) => createMutation({ token, ...fields }),
    update: (id, fields) => updateMutation({ token, id, ...fields }),
    remove: (id) => removeMutation({ token, id }),
  })
}
