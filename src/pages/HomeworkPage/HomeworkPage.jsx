import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { BookOpenCheck, Check, CircleDot, FileText, ImagePlus, Loader2, Send, X } from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'
import { EmptyState } from '@/shared/ui/empty-state'
import { Skeleton } from '@/shared/ui/skeleton'
import { useHomeworkActions, useMyHomeworks } from '@/entities/homework/model/store'
import { shrinkImage } from '@/shared/lib/image'
import { HOMEWORK } from '@/shared/config/constants'
import { formatDayKey } from '@/shared/lib/date'
import { getDayKey } from '@/shared/lib/stats/monthlyGoal'
import { HomeworkHeader, Verdict } from '@/pages/HomeworkPage/parts'
import { useNow } from '@/pages/HomeworkPage/time'
import { CodeHomework } from '@/pages/HomeworkPage/CodeHomework'

const ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf'

/** The answer form: a text answer and/or up to `MAX_FILES` photos or PDFs. */
function HandInForm({ homework, onDone }) {
  const { handIn } = useHomeworkActions()
  const [text, setText] = useState('')
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const input = useRef(null)

  const addFiles = async (list) => {
    const picked = [...list].slice(0, HOMEWORK.MAX_FILES - files.length)
    const ready = []
    for (const f of picked) {
      if (!ACCEPT.split(',').includes(f.type)) {
        toast.error(`${f.name}: faqat rasm yoki PDF`)
        continue
      }
      const small = await shrinkImage(f)
      if (small.size > HOMEWORK.MAX_FILE_BYTES) {
        toast.error(`${f.name}: 10 MB dan katta`)
        continue
      }
      ready.push(small)
    }
    setFiles((prev) => [...prev, ...ready].slice(0, HOMEWORK.MAX_FILES))
  }

  const send = async () => {
    if (!text.trim() && files.length === 0) {
      toast.error('Javob yozing yoki daftaringiz rasmini yuklang')
      return
    }
    setBusy(true)
    try {
      const res = await handIn(homework.id, text, files)
      if (!res?.ok) {
        toast.error(res?.error ?? "Topshirib bo'lmadi")
        return
      }
      toast.success('Topshirildi! AI tekshirmoqda…')
      onDone?.()
    } catch (err) {
      toast.error(err?.data ?? "Yuklab bo'lmadi. Internetni tekshirib qayta urinib ko'ring.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Javobingizni shu yerga yozing (yoki daftar rasmini yuklang)"
        maxLength={HOMEWORK.MAX_TEXT}
      />
      {files.length > 0 && (
        <div>
          {files.map((f, i) => (
            <span key={`${f.name}:${i}`}>
              {f.type === 'application/pdf' ? <FileText /> : <ImagePlus />}
              <span>{f.name}</span>
              <button type="button" aria-label="Olib tashlash" onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}>
                <X />
              </button>
            </span>
          ))}
        </div>
      )}
      <div>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <Button type="button" variant="outline" disabled={busy || files.length >= HOMEWORK.MAX_FILES} onClick={() => input.current?.click()}>
          <ImagePlus /> Rasm / PDF ({files.length}/{HOMEWORK.MAX_FILES})
        </Button>
        <Button type="button" onClick={send} disabled={busy}>
          {busy ? <Loader2 /> : <Send />} Topshirish
        </Button>
      </div>
      <p>
        Vazifani o'zingiz bajaring: AI yordamida yozilgan ish aniqlansa, coin kamaytiriladi va ustozga ko'rinadi.
      </p>
    </div>
  )
}

/** Photo / PDF / text homework: one answer for the whole task. */
function FilesHomework({ homework, now }) {
  const sub = homework.submission
  const open = homework.dueAt > now
  const canHandIn = open && (!sub || sub.status === 'failed')
  return (
    <Card>
      <CardContent>
        <HomeworkHeader homework={homework} now={now} />
        {sub && <Verdict sub={sub} maxCoins={homework.maxCoins} />}
        {canHandIn && <HandInForm homework={homework} />}
        {!open && !sub && <p>Muddat tugagan — topshirilmadi.</p>}
      </CardContent>
    </Card>
  )
}

/** Where a lesson's homework stands for this student. */
function homeworkState(lesson, now) {
  const h = lesson.homework
  if (!h) return 'none'
  const st = h.submission?.status
  if (st === 'checked' || st === 'checking') return 'done'
  if (h.dueAt <= now) return 'missed'
  return 'open'
}


/** The lessons as a scrollable row of chips: which ones have homework, and its state. */
function LessonPicker({ lessons, selectedId, onSelect, now }) {
  // lessons without homework only on request — there are dozens of them
  const [all, setAll] = useState(false)
  const withHomework = lessons.filter((l) => l.homework)
  const shown = all || withHomework.length === 0 ? lessons : lessons.filter((l) => l.homework || l.id === selectedId)
  const hidden = lessons.length - shown.length
  return (
    <div>
      <div>
        {shown.map((l) => {
          const state = homeworkState(l, now)
                    return (
            <button
              key={l.id}
              type="button"
              onClick={() => onSelect(l.id)}
            >
              <span>
                {state === 'done' && <Check />}
                {state === 'open' && <CircleDot />}
                {l.number}-dars
              </span>
              <span>{state === 'none' ? "vazifa yo'q" : state === 'open' ? 'vazifa bor' : state === 'done' ? 'yuborilgan' : "o'tib ketgan"}</span>
            </button>
          )
        })}
        {(hidden > 0 || all) && withHomework.length > 0 && (
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
          >
            {all ? 'Faqat vazifali darslar' : `Hamma darslar (+${hidden})`}
          </button>
        )}
      </div>
    </div>
  )
}

/** Student: pick a lesson; if it has homework, do it here — code exercises in the built-in
 * editor, or a photo / PDF answer — and get the AI's score, coins and feedback right away. */
export function HomeworkPage() {
  const lessons = useMyHomeworks()
  const now = useNow()
  const [pickedId, setPickedId] = useState(null)

  if (lessons === undefined) {
    return (
      <div>
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    )
  }

  // by default: the oldest homework still to do, else the latest lesson with homework
  const firstOpen = [...lessons].reverse().find((l) => homeworkState(l, now) === 'open')
  const fallback = firstOpen ?? lessons.find((l) => l.homework) ?? lessons[0]
  const selected = lessons.find((l) => l.id === pickedId) ?? fallback
  const homework = selected?.homework

  return (
    <div>
      <div>
        <h2>Uy vazifalari</h2>
        <p>Darsni tanlang — vazifa bo'lsa, masalalarni shu yerda ishlang. AI darhol tekshiradi va coin tushadi.</p>
      </div>
      {lessons.length === 0 ? (
        <EmptyState icon={BookOpenCheck} title="Hali dars o'tilmagan" description="Darslar va ularning uy vazifalari shu yerda paydo bo'ladi." />
      ) : (
        <>
          <LessonPicker lessons={lessons} selectedId={selected?.id} onSelect={setPickedId} now={now} />
          {!homework ? (
            <EmptyState
              icon={BookOpenCheck}
              title={`${selected.number}-darsga uy vazifasi berilmagan`}
              description={`${formatDayKey(getDayKey(selected.date))}. Ustoz vazifa berganda bildirishnoma keladi.`}
            />
          ) : homework.mode === 'code' ? (
            <CodeHomework key={homework.id} homework={homework} now={now} />
          ) : (
            <FilesHomework key={homework.id} homework={homework} now={now} />
          )}
        </>
      )}
    </div>
  )
}
