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
        <Button variant="ghost" size="icon"  aria-label="Parolni almashtirish" title="Parolni almashtirish">
          <KeyRound />
        </Button>
      </DialogTrigger>
      <DialogContent>
        {saved ? (
          <>
            <DialogHeader>
              <DialogTitle>
                <Check /> Parol almashtirildi
              </DialogTitle>
              <DialogDescription>
                {student.fullName} uchun yangi parol. {saved.signedOut ? `${saved.signedOut} ta qurilmadan chiqarildi.` : ''}
              </DialogDescription>
            </DialogHeader>
            <div>
              <p>
                <span>Login: </span>
                <b>{saved.login}</b>
              </p>
              <p>
                <span>Parol: </span>
                <b>{saved.password}</b>
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={copy}>
                <Copy /> Nusxalash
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
            <div>
              <Label htmlFor="new-student-password">Yangi parol</Label>
              <div>
                <Input id="new-student-password" value={password} maxLength={64} onChange={(e) => setPassword(e.target.value)}  autoComplete="off" />
                <Button type="button" variant="outline" size="icon" onClick={() => setPassword(randomPassword())} aria-label="Boshqa parol" title="Boshqa parol">
                  <RefreshCw />
                </Button>
              </div>
              <p>Kamida 4 belgi, bo'sh joysiz. O'zingiz yozishingiz ham mumkin.</p>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={busy || password.trim().length < 4}>
                {busy && <Loader2 />} Saqlash
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
