import { useState } from 'react'
import { toast } from 'sonner'
import { Check, Copy, KeyRound, Loader2, RefreshCw } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { useStudentPasswordActions } from '@/entities/student/model/store'

/** Easy to read out and type: no 0/O, 1/l. */
function randomPassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789'
  const bytes = crypto.getRandomValues(new Uint8Array(6))
  return [...bytes].map((b) => chars[b % chars.length]).join('')
}

/** Teacher: give a student a new password (forgotten, or shared with someone). */
export function SetStudentPasswordDialog({ student }) {
  const { setStudentPassword } = useStudentPasswordActions()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(null)

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      setSaved(await setStudentPassword(student.id, password))
    } catch (err) {
      toast.error(err?.data ?? "Parolni o'zgartirib bo'lmadi")
    } finally {
      setBusy(false)
    }
  }

  const copy = () =>
    navigator.clipboard?.writeText(`Login: ${saved.login}\nParol: ${saved.password}`).then(() => toast.success('Nusxalandi'), () => {})

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setPassword(randomPassword())
          setSaved(null)
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="size-7" aria-label="Parolni almashtirish" title="Parolni almashtirish">
          <KeyRound className="size-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        {saved ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Check className="size-5 text-ok" /> Parol almashtirildi
              </DialogTitle>
              <DialogDescription>
                {student.fullName} uchun yangi parol. {saved.signedOut ? `${saved.signedOut} ta qurilmadan chiqarildi.` : ''}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1 rounded-xl bg-raised p-3 font-mono text-sm">
              <p>
                <span className="text-muted">Login: </span>
                <b>{saved.login}</b>
              </p>
              <p>
                <span className="text-muted">Parol: </span>
                <b>{saved.password}</b>
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={copy} className="gap-1.5">
                <Copy className="size-4" /> Nusxalash
              </Button>
              <Button onClick={() => setOpen(false)}>Yopish</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={save}>
            <DialogHeader>
              <DialogTitle>Parolni almashtirish</DialogTitle>
              <DialogDescription>
                {student.fullName} ({student.login}). Saqlangach, o'quvchi hamma qurilmadan chiqariladi va yangi parol bilan kiradi.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5 py-4">
              <Label htmlFor="new-student-password">Yangi parol</Label>
              <div className="flex gap-2">
                <Input id="new-student-password" value={password} maxLength={64} onChange={(e) => setPassword(e.target.value)} className="font-mono" autoComplete="off" />
                <Button type="button" variant="outline" size="icon" onClick={() => setPassword(randomPassword())} aria-label="Boshqa parol" title="Boshqa parol">
                  <RefreshCw className="size-4" />
                </Button>
              </div>
              <p className="text-xs text-muted">Kamida 4 belgi, bo'sh joysiz. O'zingiz yozishingiz ham mumkin.</p>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={busy || password.trim().length < 4}>
                {busy && <Loader2 className="size-4 animate-spin" />} Saqlash
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
