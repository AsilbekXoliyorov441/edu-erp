import { useMutation, useQuery } from 'convex/react'
import { api } from '@convex/_generated/api'
import { useAuthStore } from '@/entities/session/model/store'

/** Teacher: { templates, given, plans } (`undefined` while loading). */
export function useHomeworkBank() {
  const token = useAuthStore((s) => s.token)
  const role = useAuthStore((s) => s.role)
  return useQuery(api.homeworkBank.list, token && role === 'teacher' ? { token } : 'skip')
}

export function useHomeworkBankActions() {
  const token = useAuthStore((s) => s.token)
  const saveTemplate = useMutation(api.homeworkBank.saveTemplate)
  const removeTemplate = useMutation(api.homeworkBank.removeTemplate)
  const assign = useMutation(api.homeworkBank.assign)
  const removePlan = useMutation(api.homeworkBank.removePlan)
  return {
    saveTemplate: (content, id) => saveTemplate({ token, ...content, ...(id ? { id } : {}) }),
    removeTemplate: (id) => removeTemplate({ token, id }),
    assign: (args) => assign({ token, ...args }),
    removePlan: (id) => removePlan({ token, id }),
  }
}
