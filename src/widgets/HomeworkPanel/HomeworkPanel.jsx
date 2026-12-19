import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AlertTriangle, BookOpenCheck, Bot, ChevronDown, Code2, Sparkles, Coins, FileText, Image, Loader2, Plus, RefreshCw, Trash2, XCircle } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/shared/ui/alert-dialog'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { EmptyState } from '@/shared/ui/empty-state'
import { useGroupHomeworks, useHomeworkActions, useHomeworkSubmissions } from '@/entities/homework/model/store'
import { HOMEWORK, homeworkLanguageFor } from '@/shared/config/constants'
import { formatUzDayTime } from '@/shared/lib/date'
import { parseExercises } from '@/shared/lib/homework/parseExercises'
import { cn } from '@/shared/lib/utils'
import { nextLessonStart, toDateTimeLocal } from '@/shared/lib/schedule'

/** Default deadline: when the group's next lesson starts (two days ahead at 20:00 for a group
 * without a weekly track). */
function defaultDue(group) {
  const next = nextLessonStart(group)
  if (next) return toDateTimeLocal(next)
  const d = new Date(Date.now() + 2 * 86400000)
  d.setHours(20, 0, 0, 0)
  return toDateTimeLocal(d.getTime())
}

/** Exercises as the bulk textarea shows them (and `parseExercises` reads them back). */
const exercisesToBulk = (exercises = []) =>
  exercises.map((e, i) => `${i + 1}. ${e.text}${e.solution ? `\nJavob: ${e.solution}` : ''}`).join('\n\n')

/** The homework form (AI draft, code / files, coins, deadline) in a dialog. Used to give
 * homework to a group's lesson and, without a group, to write homework into the bank.
 * `onSubmit(content, dueAt)` saves; `withDue` shows the deadline (needs `group`). */
export function HomeworkFormDialog({ group = null, direction, heading, description, trigger, submitLabel = 'Berish', initial = null, withDue = true, onSubmit }) {
  const { generate } = useHomeworkActions()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState(initial?.title ?? '')
  const [task, setTask] = useState(initial?.mode === 'code' ? '' : (initial?.task ?? ''))
  const [criteria, setCriteria] = useState(initial?.criteria ?? '')
  const [mode, setMode] = useState(initial?.mode ?? 'code')
  const [language, setLanguage] = useState(() => initial?.language ?? homeworkLanguageFor(group?.direction ?? direction))
  // all exercises pasted in one go (e.g. straight from an AI chat), split by their numbers
  const [bulk, setBulk] = useState(() => [initial?.mode === 'code' ? initial?.task : '', exercisesToBulk(initial?.exercises)].filter(Boolean).join('\n\n'))
  const parsed = useMemo(() => parseExercises(bulk), [bulk])
  const [maxCoins, setMaxCoins] = useState(initial?.maxCoins ?? HOMEWORK.MAX_COINS)
  const [due, setDue] = useState(() => defaultDue(group))
  const [busy, setBusy] = useState(false)
  const [aiTopic, setAiTopic] = useState('')
  const [aiLevel, setAiLevel] = useState('easy')
  const [aiCount, setAiCount] = useState(5)
  const [aiBusy, setAiBusy] = useState(false)

  /** Gemini drafts the exercises; they land in the textarea below for the teacher to edit. */
  const generateWithAi = async () => {
    setAiBusy(true)
    try {
      const draft = await generate({ ...(group ? { groupId: group.id } : { direction: direction ?? 'other' }), topic: aiTopic, level: aiLevel, count: aiCount, language })
      setBulk(draft.exercises.map((e, i) => `${i + 1}. ${e.text}${e.solution ? `\nJavob: ${e.solution}` : ''}`).join('\n\n'))
      if (!title.trim()) setTitle(draft.title)
      toast.success(`AI ${draft.exercises.length} ta masala tuzdi — tekshirib, kerak bo'lsa tahrirlang`)
    } catch (err) {
      toast.error(err?.data ?? "AI masala tuza olmadi")
    } finally {
      setAiBusy(false)
    }
  }

  const save = async () => {
    setBusy(true)
    try {
      await onSubmit(
        {
          title,
          task,
          criteria,
          mode,
          ...(mode === 'code' ? { language, exercises: parsed.exercises } : {}),
          ...(mode === 'code' ? { task: [task.trim(), parsed.intro].filter(Boolean).join('\n\n') } : {}),
          maxCoins,
        },
        withDue ? new Date(due).getTime() : undefined,
      )
      setOpen(false)
      if (!initial) {
        setTitle('')
        setTask('')
        setCriteria('')
        setBulk('')
      }
      setDue(defaultDue(group))
    } catch (err) {
      toast.error(err?.data ?? "Saqlab bo'lmadi")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setDue(defaultDue(group))
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
          <DialogDescription>{description ?? "O'quvchilar o'z akkauntidan topshiradi, AI tekshiradi va coin darhol tushadi."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="hw-title">Nomi</Label>
            <Input id="hw-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Masalan: Sikllar — 5 ta masala" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'code', icon: Code2, label: 'Kod muharriri', hint: 'masalalar, kod yoziladi' },
              { id: 'files', icon: Image, label: 'Rasm yoki PDF', hint: 'daftar rasmi, hujjat' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={cn(
                  'flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left',
                  mode === m.id ? 'border-accent bg-accent-soft' : 'border-line hover:bg-accent-soft',
                )}
              >
                <m.icon className={cn('size-5 shrink-0', mode === m.id ? 'text-accent' : 'text-muted')} />
                <span>
                  <span className="block text-sm font-semibold text-fg">{m.label}</span>
                  <span className="block text-xs text-muted">{m.hint}</span>
                </span>
              </button>
            ))}
          </div>
          {mode === 'code' ? (
            <>
              <div className="space-y-1.5">
                <Label>Dasturlash tili</Label>
                <div className="flex flex-wrap gap-1">
                  {HOMEWORK.LANGUAGES.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setLanguage(l.id)}
                      className={cn(
                        'h-9 cursor-pointer rounded-lg border px-3 text-sm font-semibold',
                        language === l.id ? 'border-accent bg-primary text-on-primary' : 'border-line hover:bg-accent-soft',
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2.5 rounded-xl border border-accent/40 bg-accent-soft/40 p-3">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                  <Sparkles className="size-4 text-accent" /> AI bilan tuzish
                </p>
                <Input value={aiTopic} maxLength={300} onChange={(e) => setAiTopic(e.target.value)} placeholder="Mavzu, masalan: for sikli va massivlar" />
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex gap-1">
                    {[
                      { id: 'easy', label: 'Oson' },
                      { id: 'medium', label: "O'rta" },
                      { id: 'hard', label: 'Qiyin' },
                    ].map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setAiLevel(l.id)}
                        className={cn(
                          'h-9 cursor-pointer rounded-lg border px-3 text-sm font-semibold',
                          aiLevel === l.id ? 'border-accent bg-primary text-on-primary' : 'border-line bg-surface hover:bg-accent-soft',
                        )}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number"
                      min={1}
                      max={HOMEWORK.MAX_EXERCISES}
                      value={aiCount}
                      onChange={(e) => setAiCount(Math.max(1, Math.min(HOMEWORK.MAX_EXERCISES, Number(e.target.value) || 1)))}
                      className="h-9 w-16"
                    />
                    <span className="text-sm text-muted">ta masala</span>
                  </div>
                  <Button type="button" size="sm" className="ml-auto" onClick={generateWithAi} disabled={aiBusy || !aiTopic.trim()}>
                    {aiBusy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Tuzish
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hw-bulk">Masalalar — hammasini bitta joyga tashlang</Label>
                <Textarea
                  id="hw-bulk"
                  value={bulk}
                  onChange={(e) => setBulk(e.target.value)}
                  className="min-h-[180px] font-mono text-sm"
                  placeholder={"Savollarni javoblari bilan qo'ying, masalan:\n\n1. 1 dan 100 gacha sonlar yig'indisini toping\nJavob: console.log(5050)\n\n2. 5 ning karra jadvalini chiqaring\nJavob: for (let i = 1; i <= 10; i++) console.log(5 * i)"}
                />
                <p className="text-xs text-muted">
                  Raqamlar bo'yicha ajratiladi: «1.», «2)», «3-masala», «Masala 4:». Javob har savol tagida «Javob:» / «Yechim:» bilan yoki oxirida «Javoblar:» bo'limida
                  bo'lishi mumkin — o'quvchi uni faqat ishlab yuborgandan keyin ko'radi. Javobi yo'q masalaga AI o'zi namunaviy yechim yozadi.
                </p>
              </div>
              {parsed.exercises.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-line/70 bg-raised p-3">
                  {parsed.exercises.length > HOMEWORK.MAX_EXERCISES && (
                    <p className="text-xs font-semibold text-danger">Ko'pi bilan {HOMEWORK.MAX_EXERCISES} ta masala bo'lishi mumkin</p>
                  )}
                  <p className="text-xs font-semibold text-fg">
                    {parsed.exercises.length} ta masala aniqlandi
                    {parsed.exercises.some((e) => e.solution) ? ` · ${parsed.exercises.filter((e) => e.solution).length} tasida javob bor` : ''} · har biri ≈ {(maxCoins / parsed.exercises.length).toFixed(1).replace('.0', '')} coin
                  </p>
                  {parsed.intro && <p className="text-xs whitespace-pre-line text-muted">Umumiy izoh: {parsed.intro}</p>}
                  <ol className="max-h-60 list-decimal space-y-1.5 overflow-y-auto pl-5 text-xs text-fg/90">
                    {parsed.exercises.map((e, i) => (
                      <li key={i} className="whitespace-pre-line">
                        {e.text.length > 220 ? `${e.text.slice(0, 220)}…` : e.text}
                        {e.solution ? (
                          <span className="mt-1 block rounded-md bg-ok-soft px-2 py-1 font-mono text-2xs text-ok">
                            Javob: {e.solution.length > 160 ? `${e.solution.slice(0, 160)}…` : e.solution}
                          </span>
                        ) : (
                          <span className="mt-0.5 block text-2xs text-muted">javob yo'q — AI namunaviy yechim yozadi</span>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="hw-task">Vazifa (o'quvchilar ko'radi)</Label>
              <Textarea id="hw-task" value={task} maxLength={HOMEWORK.MAX_TASK} onChange={(e) => setTask(e.target.value)} className="min-h-[110px]" placeholder="Nima qilish kerakligini aniq yozing" />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="hw-criteria">To'g'ri javoblar / baholash mezoni (ixtiyoriy, faqat AI ko'radi)</Label>
            <Textarea id="hw-criteria" value={criteria} maxLength={HOMEWORK.MAX_TASK} onChange={(e) => setCriteria(e.target.value)} placeholder="Masalan: 1) 120  2) for i in range(10)…  Kod ishlashi shart." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Maksimal coin</Label>
              <div className="flex gap-1">
                {Array.from({ length: HOMEWORK.MAX_COINS }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setMaxCoins(n)}
                    className={cn('h-10 flex-1 cursor-pointer rounded-lg border text-sm font-semibold', maxCoins === n ? 'border-accent bg-primary text-on-primary' : 'border-line hover:bg-accent-soft')}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            {withDue && (
              <div className="space-y-1.5">
                <Label htmlFor="hw-due">Topshirish muddati</Label>
                <Input id="hw-due" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
                <p className="text-xs text-muted">Odatda: keyingi dars boshlanishigacha</p>
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button onClick={save} disabled={busy || !title.trim() || (mode === 'code' ? parsed.exercises.length === 0 || parsed.exercises.length > HOMEWORK.MAX_EXERCISES : !task.trim())}>
            {busy && <Loader2 className="size-4 animate-spin" />} {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** Teacher: sets homework for the group's latest lesson. */
function AssignHomeworkDialog({ group, lessonNumber, disabled }) {
  const { create } = useHomeworkActions()
  return (
    <HomeworkFormDialog
      group={group}
      heading={`Uy vazifasi — ${lessonNumber}-dars`}
      trigger={
        <Button variant="secondary" disabled={disabled}>
          <Plus className="size-4" /> Uy vazifasi berish
        </Button>
      }
      onSubmit={async (content, dueAt) => {
        await create({ groupId: group.id, ...content, dueAt })
        toast.success("Uy vazifasi berildi — o'quvchilarga bildirishnoma yuborildi")
      }}
    />
  )
}

const SUSPICION = {
  high: { label: 'AI shubha: yuqori', variant: 'destructive' },
  medium: { label: "AI shubha: o'rta", variant: 'warning' },
}

/** Each exercise with the student's code, how it was entered, and the AI's verdict on it. */
function CodeAnswers({ sub, homework }) {
  return (
    <div className="space-y-2">
      {homework.exercises.map((text, i) => {
        const a = sub.answers[i]
        const res = sub.exerciseResults[i]
        const pastedShare = a && a.typed + a.pasted > 0 ? a.pasted / (a.typed + a.pasted) : 0
        return (
          <div key={i} className="space-y-1.5 rounded-lg border border-line/60 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="min-w-0 truncate text-xs font-semibold text-fg">
                {i + 1}. {text}
              </p>
              {res && <Badge variant={res.score >= 8 ? 'success' : res.score >= 5 ? 'warning' : 'destructive'}>{res.score}/10</Badge>}
            </div>
            {a ? (
              <>
                <pre className="max-h-64 overflow-auto rounded-lg bg-[#282c34] p-3 font-mono text-xs leading-relaxed text-[#abb2bf]">{a.code || '—'}</pre>
                <p className={cn('text-2xs', pastedShare > 0.5 ? 'font-semibold text-warn' : 'text-muted')}>
                  Yozdi: {a.typed} belgi · Qo'ydi (paste): {a.pasted} belgi · {Math.max(1, Math.round(a.activeMs / 60000))} daqiqa
                </p>
              </>
            ) : (
              <p className="text-xs text-muted">Javob yo'q</p>
            )}
            {res?.feedback && (
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted">
                <Bot className="mt-0.5 size-3.5 shrink-0 text-accent" /> {res.feedback}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** One student's hand-in: the AI's verdict, the files, and a way to change the coins. */
function SubmissionRow({ sub, student, homework }) {
  const { setCoins, recheck } = useHomeworkActions()
  const [busy, setBusy] = useState(false)
  const [showCode, setShowCode] = useState(false)
  const suspicion = SUSPICION[sub.aiSuspicion]
  const isCode = homework.mode === 'code'
  const draft = sub.status === 'draft'

  const run = async (fn, ok) => {
    setBusy(true)
    try {
      await fn()
      toast.success(ok)
    } catch (err) {
      toast.error(err?.data ?? 'Xatolik')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-fg">{student?.fullName ?? "O'quvchi"}</span>
          {draft && (
            <Badge variant="secondary">
              ishlamoqda · {sub.answers.filter((a) => a.done).length}/{homework.exercises.length}
            </Badge>
          )}
          {sub.status === 'checking' && (
            <Badge variant="secondary">
              <Loader2 className="size-3 animate-spin" /> tekshirilmoqda
            </Badge>
          )}
          {sub.status === 'failed' && (
            <Badge variant="destructive">
              <XCircle className="size-3" /> xato
            </Badge>
          )}
          {sub.status === 'checked' && <Badge variant="success">{sub.score}/10</Badge>}
          {suspicion && <Badge variant={suspicion.variant}>{suspicion.label}</Badge>}
          {sub.penalized && <Badge variant="warning">coin kamaytirildi</Badge>}
          {sub.teacherEdited && <Badge variant="outline">siz tuzatdingiz</Badge>}
        </div>
        {sub.status !== 'checking' && !draft && (
          <div className="flex items-center gap-1">
            {Array.from({ length: homework.maxCoins + 1 }, (_, n) => (
              <button
                key={n}
                type="button"
                disabled={busy}
                title={`${n} coin qo'yish`}
                onClick={() => run(() => setCoins(sub.id, n), `${n} coin qo'yildi`)}
                className={cn(
                  'size-8 cursor-pointer rounded-lg text-xs font-semibold disabled:opacity-50',
                  sub.status === 'checked' && sub.coins === n ? 'bg-warn text-warn' : 'bg-raised hover:bg-accent-soft',
                )}
              >
                {n}
              </button>
            ))}
            <Button size="icon" variant="ghost" disabled={busy} title="AI qayta tekshirsin" onClick={() => run(() => recheck(sub.id), 'Qayta tekshirilmoqda')}>
              <RefreshCw className="size-4" />
            </Button>
          </div>
        )}
      </div>
      {sub.error && sub.status === 'failed' && <p className="text-xs text-danger">{sub.error}</p>}
      {sub.aiReason && <p className="flex items-start gap-1.5 text-xs text-warn"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {sub.aiReason}</p>}
      {sub.feedback && (
        <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted">
          <Bot className="mt-0.5 size-3.5 shrink-0 text-accent" /> {sub.feedback}
        </p>
      )}
      {isCode && sub.answers.length > 0 && (
        <>
          <button type="button" onClick={() => setShowCode((v) => !v)} className="cursor-pointer text-xs font-semibold text-accent hover:underline">
            {showCode ? 'Kodni yashirish' : "Kodni ko'rish"}
          </button>
          {showCode && <CodeAnswers sub={sub} homework={homework} />}
        </>
      )}
      {(sub.text || sub.files.length > 0) && (
        <div className="flex flex-wrap items-center gap-2">
          {sub.text && <span className="max-w-full truncate rounded-lg bg-raised px-2 py-1 text-xs">“{sub.text.slice(0, 120)}{sub.text.length > 120 ? '…' : ''}”</span>}
          {sub.files.map((f, i) => (
            <a key={i} href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2 py-1 text-xs font-medium text-accent hover:underline">
              <FileText className="size-3.5" /> {f.contentType === 'application/pdf' ? 'PDF' : 'Rasm'} {i + 1}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

function HomeworkItem({ homework, students }) {
  const [open, setOpen] = useState(false)
  const subs = useHomeworkSubmissions(open ? homework.id : null)
  const { remove } = useHomeworkActions()
  const byId = new Map(students.map((s) => [s.id, s]))
  const handedIn = new Set((subs ?? []).map((s) => s.studentId))
  const missing = students.filter((s) => !handedIn.has(s.id))

  const del = async () => {
    try {
      await remove(homework.id)
      toast.success("O'chirildi")
    } catch (err) {
      toast.error(err?.data ?? "O'chirib bo'lmadi")
    }
  }

  return (
    <div className="rounded-xl border border-line/60">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left hover:bg-accent-soft">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-fg">
            {homework.lessonNumber ? `${homework.lessonNumber}-dars · ` : ''}
            {homework.title}
          </p>
          <p className="text-xs text-muted">
            {homework.mode === 'code' ? `${homework.exercises.length} ta masala · ` : ''}Muddat: {formatUzDayTime(homework.dueAt)} · {homework.submitted}/{students.length} topshirdi
            {homework.working > 0 ? ` · ${homework.working} ishlamoqda` : ''}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {homework.checking > 0 && <Badge variant="secondary">{homework.checking} tekshirilmoqda</Badge>}
          {homework.failed > 0 && <Badge variant="destructive">{homework.failed} xato</Badge>}
          {homework.flagged > 0 && <Badge variant="warning">{homework.flagged} AI shubha</Badge>}
          <Badge variant="coin">
            <Coins className="size-3" /> {homework.maxCoins}
          </Badge>
          <ChevronDown className={cn('size-4 text-muted transition-transform', open && 'rotate-180')} />
        </div>
      </button>
      {open && (
        <div className="border-t border-line/60">
          <div className="space-y-2 px-4 py-3 text-sm">
            {homework.task && <p className="whitespace-pre-line text-fg/90">{homework.task}</p>}
            {homework.mode === 'code' && (
              <ol className="list-decimal space-y-1 pl-5 text-fg/90">
                {homework.exercises.map((e, i) => (
                  <li key={i} className="whitespace-pre-line">
                    {e}
                    {homework.solutions?.[i] && (
                      <span className="mt-1 block rounded-md bg-ok-soft px-2 py-1 font-mono text-xs whitespace-pre-wrap text-ok">Javob: {homework.solutions[i]}</span>
                    )}
                  </li>
                ))}
              </ol>
            )}
            {homework.criteria && <p className="text-xs whitespace-pre-line text-muted"><b>Mezon (faqat AI ko'radi):</b> {homework.criteria}</p>}
          </div>
          {subs === undefined ? (
            <p className="px-4 py-3 text-sm text-muted">Yuklanmoqda…</p>
          ) : (
            <div className="divide-y divide-line/50 border-t border-line/60">
              {subs.map((s) => (
                <SubmissionRow key={s.id} sub={s} student={byId.get(s.studentId)} homework={homework} />
              ))}
              {missing.length > 0 && (
                <p className="px-4 py-3 text-xs text-muted">
                  <b>Topshirmaganlar:</b> {missing.map((s) => s.fullName).join(', ')}
                </p>
              )}
            </div>
          )}
          <div className="flex justify-end border-t border-line/60 px-4 py-2">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="ghost" className="text-danger">
                  <Trash2 className="size-4" /> O'chirish
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Uy vazifasini o'chirish</AlertDialogTitle>
                  <AlertDialogDescription>
                    <strong className="text-fg">{homework.title}</strong> o'chiriladi. O'quvchilarning topshiriqlari va ulardan tushgan coinlar ham o'chadi. Bu amalni ortga
                    qaytarib bo'lmaydi.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
                  <AlertDialogAction onClick={del}>Ha, o'chirish</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      )}
    </div>
  )
}

/** Teacher: the group's homework — set new homework and review what the AI decided. */
export function HomeworkPanel({ group, students, latestLessonNumber }) {
  const list = useGroupHomeworks(group.id)
  const takenLatest = (list ?? []).some((h) => h.lessonNumber === latestLessonNumber)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted">
          Vazifa oxirgi o'tilgan darsga beriladi. O'quvchilar o'z akkauntidan topshiradi, AI tekshiradi, izoh yozadi va "Uy vazifasi" coinini o'zi qo'yadi. AI yordamida yozilgan ish
          aniqlansa, coin yarmiga tushadi va o'quvchi ogohlantiriladi. Istalgan bahoni o'zingiz tuzatishingiz mumkin.
        </p>
        <AssignHomeworkDialog group={group} lessonNumber={latestLessonNumber} disabled={!latestLessonNumber || takenLatest} />
      </div>
      {!latestLessonNumber && <p className="text-sm text-warn">Avval birinchi darsni o'tkazib saqlang — uy vazifasi shu darsga beriladi.</p>}
      {takenLatest && <p className="text-sm text-muted">{latestLessonNumber}-darsga vazifa berilgan. Keyingisini yangi darsdan keyin bering.</p>}
      {list === undefined ? (
        <p className="text-sm text-muted">Yuklanmoqda…</p>
      ) : list.length === 0 ? (
        <EmptyState icon={BookOpenCheck} title="Hali uy vazifasi berilmagan" description="Birinchi vazifani bering — vazifa berilgan darsdan keyingi darsda uy vazifasi coinini AI qo'yadi." />
      ) : (
        <div className="space-y-2">
          {list.map((h) => (
            <HomeworkItem key={h.id} homework={h} students={students} />
          ))}
        </div>
      )}
    </div>
  )
}
