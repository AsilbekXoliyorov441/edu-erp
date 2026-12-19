import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Segmented } from '@/shared/ui/page'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Button } from '@/shared/ui/button'
import { useAuthStore } from '@/entities/session/model/store'
import { ROLES, ROUTES } from '@/shared/config/constants'

export function LoginForm() {
  const [role, setRole] = useState(ROLES.TEACHER)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const loginTeacher = useAuthStore((s) => s.loginTeacher)
  const loginStudent = useAuthStore((s) => s.loginStudent)
  const navigate = useNavigate()
  const location = useLocation()

  const handleRoleChange = (value) => {
    setRole(value)
    setIdentifier('')
    setPassword('')
    setError(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    let result
    try {
      result =
        role === ROLES.TEACHER ? await loginTeacher(identifier, password) : await loginStudent(identifier, password)
    } catch (err) {
      console.error('Login failed', err)
      result = { ok: false, error: "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring." }
    }
    setSubmitting(false)

    if (!result.ok) {
      setError(result.error)
      return
    }

    const fallback = role === ROLES.TEACHER ? ROUTES.DASHBOARD : ROUTES.LEADERBOARD
    navigate(location.state?.from?.pathname ?? fallback, { replace: true })
  }

  return (
    <form onSubmit={handleSubmit}  noValidate={false}>
      <Segmented
        label="Kim sifatida"
        value={role}
        onChange={handleRoleChange}
        options={[
          { value: ROLES.TEACHER, label: "O'qituvchi" },
          { value: ROLES.STUDENT, label: "O'quvchi" },
        ]}
      />

      <div>
        <Label htmlFor="identifier">Login</Label>
        <Input
          id="identifier"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          aria-invalid={error ? true : undefined}
          required
        />
      </div>

      <div>
        <Label htmlFor="password">Parol</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error ? true : undefined}
          required
        />
      </div>

      {error && (
        <p role="alert">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" aria-disabled={submitting || undefined} disabled={submitting}>
        {submitting ? 'Tekshirilmoqda…' : 'Kirish'}
      </Button>
    </form>
  )
}
