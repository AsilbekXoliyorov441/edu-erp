import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { BookOpenCheck, ChevronDown, CalendarClock, Code2, Copy, Image, Pencil, Plus, Search, Send, Trash2 } from 'lucide-react'
import { PageHeader, Toolbar, Segmented } from '@/shared/ui/page'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { EmptyState } from '@/shared/ui/empty-state'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { HomeworkFormDialog } from '@/widgets/HomeworkPanel/HomeworkPanel'
import { useHomeworkBank, useHomeworkBankActions } from '@/entities/homework-bank/model/store'
import { useGroupStore } from '@/entities/group/model/store'
import { useLessonStore } from '@/entities/lesson/model/store'
import { nextLessonStart, toDateTimeLocal } from '@/shared/lib/schedule'
import { formatUzDayTime } from '@/shared/lib/date'

const contentOf = (h) => ({
  title: h.title,
  task: h.task,
  criteria: h.criteria,
  mode: h.mode,
  language: h.language,
  exercises: h.exercises,
  maxCoins: h.maxCoins,
})

/** Gives one homework to a group: pick the group and the lesson number. A lesson already held
 * gets it now; a lesson still ahead gets it automatically the moment it is saved. */
function AssignDialog({ item, source, taken }) {
  const groups = useGroupStore((s) => s.items)
  const lessons = useLessonStore((s) => s.items)
  const { assign } = useHomeworkBankActions()
  const [open, setOpen] = useState(false)
  const [groupId, setGroupId] = useState('')
  const [number, setNumber] = useState('')
  const [due, setDue] = useState('')
  const [busy, setBusy] = useState(false)

  const sorted = [...groups].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  const group = groups.find((g) => g.id === groupId)
  const groupLessons = lessons.filter((l) => l.groupId === groupId)
  const latest = groupLessons.reduce((m, l) => Math.max(m, l.lessonNumber), 0)
  const n = Number(number)
  const held = groupLessons.some((l) => l.lessonNumber === n)
  const busyLesson = taken.has(`${groupId}:${n}`)

  /** The suggested lesson: the latest one if it has no homework yet, else the next one. */
  const pickGroup = (id) => {
    setGroupId(id)
    const g = groups.find((x) => x.id === id)
    const ls = lessons.filter((l) => l.groupId === id)
    const last = ls.reduce((m, l) => Math.max(m, l.lessonNumber), 0)
    const suggest = last && !taken.has(`${id}:${last}`) ? last : last + 1
    setNumber(String(suggest))
    const next = nextLessonStart(g)
    setDue(next ? toDateTimeLocal(next) : '')
  }

  let hint = null
  if (group && n >= 1) {
    if (busyLesson) hint = { tone: 'text-danger', text: `${group.name} guruhining ${n}-darsiga vazifa allaqachon berilgan yoki rejalashtirilgan.` }
    else if (held) hint = { tone: 'text-ok', text: `${n}-dars o'tilgan — vazifa hozir beriladi va o'quvchilarga xabar boradi.` }
    else if (n > latest) hint = { tone: 'text-accent', text: `${n}-dars hali o'tilmagan (oxirgisi ${latest || '—'}). Rejalashtiriladi: shu dars saqlanganda avtomatik beriladi, muddat — keyingi dars boshlanishi.` }
    else hint = { tone: 'text-danger', text: `${n}-dars bu guruhda yo'q (o'chirilgan).` }
  }
  const canSave = group && n >= 1 && !busyLesson && (held || n > latest)

  const save = async () => {
    setBusy(true)
    try {
      const res = await assign({
        ...(source === 'template' ? { templateId: item.id } : { homeworkId: item.id }),
        groupId,
        lessonNumber: n,
        ...(held && due ? { dueAt: new Date(due).getTime() } : {}),
      })
      toast.success(
        res.status === 'given'
          ? `${group.name} · ${n}-darsga berildi — o'quvchilarga xabar yuborildi`
          : `${group.name} · ${n}-darsga rejalashtirildi`,
      )
      setOpen(false)
    } catch (err) {
      toast.error(err?.data ?? "Berib bo'lmadi")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setGroupId('')
          setNumber('')
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <Send className="size-4" /> Guruhga berish
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Guruhga berish</DialogTitle>
          <DialogDescription>«{item.title}» — qaysi guruhning qaysi darsiga?</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Guruh</Label>
            <Select value={groupId} onValueChange={pickGroup}>
              <SelectTrigger aria-label="Guruh">
                <SelectValue placeholder="Guruhni tanlang" />
              </SelectTrigger>
              <SelectContent>
                {sorted.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {group && (
            <div className="space-y-1.5">
              <Label htmlFor="assign-lesson">Dars raqami</Label>
              <Input id="assign-lesson" type="number" min={1} value={number} onChange={(e) => setNumber(e.target.value)} />
              <p className="text-xs text-muted">Oxirgi o'tilgan dars: {latest ? `${latest}-dars` : "hali yo'q"}</p>
            </div>
          )}
          {group && held && !busyLesson && (
            <div className="space-y-1.5">
              <Label htmlFor="assign-due">Topshirish muddati</Label>
              <Input id="assign-due" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
              <p className="text-xs text-muted">Odatda: keyingi dars boshlanishigacha</p>
            </div>
          )}
          {hint && <p className={`text-sm font-medium ${hint.tone}`}>{hint.text}</p>}
        </div>
        <DialogFooter>
          <Button onClick={save} disabled={busy || !canSave}>
            {held ? 'Hozir berish' : 'Rejalashtirish'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Meta({ item }) {
  const code = item.mode === 'code'
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      <span className="inline-flex items-center gap-1">
        {code ? <Code2 className="size-3.5" aria-hidden="true" /> : <Image className="size-3.5" aria-hidden="true" />}
        {code ? `${item.exercises.length} ta masala` : 'Rasm / PDF'}
      </span>
      <span>{item.maxCoins} coingacha</span>
    </span>
  )
}

/** What the homework actually asks: the intro text, then each exercise (and its answer). */
function Details({ item }) {
  const code = item.mode === 'code'
  return (
    <div className="space-y-3 border-t border-line bg-raised/50 px-4 py-3">
      {item.task && <p className="text-sm whitespace-pre-wrap text-fg">{item.task}</p>}
      {code && (
        <ol className="space-y-2">
          {item.exercises.map((e, i) => (
            <li key={i} className="rounded-lg border border-line bg-surface p-3">
              <p className="text-sm whitespace-pre-wrap text-fg">
                <span className="mr-1 font-semibold text-accent">{i + 1}.</span>
                {e.text}
              </p>
              {e.solution && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-semibold text-muted">Javobni ko'rish</summary>
                  <pre className="mt-1 overflow-x-auto rounded-md bg-raised p-2 text-xs">{e.solution}</pre>
                </details>
              )}
            </li>
          ))}
        </ol>
      )}
      {item.criteria && (
        <p className="text-xs whitespace-pre-wrap text-muted">
          <span className="font-semibold">Tekshirish mezoni: </span>
          {item.criteria}
        </p>
      )}
    </div>
  )
}

function Row({ item, children, badge }) {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex min-w-0 grow cursor-pointer items-start gap-2 text-left"
        >
          <ChevronDown className={`mt-0.5 size-4 shrink-0 text-faint transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
          <span className="flex min-w-0 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2">
              {badge}
              <span className="truncate text-sm font-semibold text-fg hover:text-accent">{item.title}</span>
            </span>
            <Meta item={item} />
          </span>
        </button>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
      {open && <Details item={item} />}
    </div>
  )
}

/** Teacher: the homework bank — write homework once (by hand or with AI), keep it, and hand it
 * (or any homework already given to one group) to any group's lesson. */
export function HomeworkBankPage() {
  const bank = useHomeworkBank()
  const { saveTemplate, removeTemplate, removePlan } = useHomeworkBankActions()
  const [tab, setTab] = useState('given')
  const [query, setQuery] = useState('')

  const taken = useMemo(() => {
    const set = new Set()
    bank?.given.forEach((h) => set.add(`${h.groupId}:${h.lessonNumber}`))
    bank?.plans.forEach((p) => set.add(`${p.groupId}:${p.lessonNumber}`))
    return set
  }, [bank])

  const needle = query.trim().toLocaleLowerCase()
  const match = (h) => !needle || `${h.title} ${h.groupName ?? ''}`.toLocaleLowerCase().includes(needle)

  const newButton = (
    <HomeworkFormDialog
      withDue={false}
      heading="Yangi vazifa — bankka"
      description="Bir marta yozing (yoki AI bilan tuzing), keyin istalgan guruhning istalgan darsiga bering."
      submitLabel="Bankka saqlash"
      trigger={
        <Button>
          <Plus className="size-4" /> Yangi vazifa
        </Button>
      }
      onSubmit={async (content) => {
        await saveTemplate(content)
        toast.success('Vazifa bankka saqlandi — endi «Guruhga berish» bilan bering')
        setTab('bank')
      }}
    />
  )

  const saveCopy = async (h) => {
    try {
      await saveTemplate(contentOf(h))
      toast.success('Bankka nusxa saqlandi')
    } catch (err) {
      toast.error(err?.data ?? "Saqlab bo'lmadi")
    }
  }

  const lists = {
    given: bank?.given.filter(match) ?? [],
    bank: bank?.templates.filter(match) ?? [],
    plans: bank?.plans.filter(match) ?? [],
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Uy vazifalari"
        description="Vazifalar banki: yozing yoki AI bilan tuzing, istalgan guruhning istalgan darsiga bering. Hali o'tilmagan darsga ham — dars saqlanganda o'zi beriladi."
        actions={newButton}
      />

      <Toolbar
        start={
          <Segmented
            label="Bo'lim"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'given', label: 'Berilganlar', count: bank?.given.length },
              { value: 'bank', label: 'Mening bankim', count: bank?.templates.length },
              { value: 'plans', label: 'Rejalashtirilgan', count: bank?.plans.length },
            ]}
          />
        }
        end={
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" aria-hidden="true" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Qidirish: nom yoki guruh" className="w-64 pl-9" aria-label="Qidirish" />
          </div>
        }
      />

      {bank === undefined ? (
        <p className="text-sm text-muted">Yuklanmoqda…</p>
      ) : lists[tab].length === 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          {tab === 'given' && <EmptyState icon={BookOpenCheck} title="Hali vazifa berilmagan" description="Guruh sahifasidagi «Uy vazifalari» bo'limidan yoki shu yerdan bering." />}
          {tab === 'bank' && <EmptyState icon={BookOpenCheck} title="Bank bo'sh" description="«Yangi vazifa» bilan yozing yoki «Berilganlar»dan nusxa oling." action={newButton} />}
          {tab === 'plans' && <EmptyState icon={CalendarClock} title="Rejalashtirilgan vazifa yo'q" description="Vazifani hali o'tilmagan darsga bersangiz, shu yerda turadi." />}
        </div>
      ) : (
        <div className="divide-y divide-line rounded-xl border border-line bg-surface">
          {tab === 'given' &&
            lists.given.map((h) => (
              <Row key={h.id} item={h} badge={<Badge variant="secondary">{h.groupName} · {h.lessonNumber}-dars</Badge>}>
                <span className="text-xs text-muted">Muddat: {formatUzDayTime(h.dueAt)}</span>
                <Button size="sm" variant="ghost" onClick={() => saveCopy(h)} title="Bankka nusxa">
                  <Copy className="size-4" /> Bankka
                </Button>
                <AssignDialog item={h} source="homework" taken={taken} />
              </Row>
            ))}
          {tab === 'bank' &&
            lists.bank.map((t) => (
              <Row key={t.id} item={t}>
                <HomeworkFormDialog
                  withDue={false}
                  initial={t}
                  heading="Vazifani tahrirlash"
                  description="O'zgarish faqat bankdagi nusxaga ta'sir qiladi; berilgan vazifalar o'zgarmaydi."
                  submitLabel="Saqlash"
                  trigger={
                    <Button size="sm" variant="ghost" aria-label="Tahrirlash">
                      <Pencil className="size-4" />
                    </Button>
                  }
                  onSubmit={async (content) => {
                    await saveTemplate(content, t.id)
                    toast.success('Saqlandi')
                  }}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="O'chirish"
                  onClick={() => removeTemplate(t.id).then(() => toast.success("Bankdan o'chirildi"), (err) => toast.error(err?.data ?? "O'chirib bo'lmadi"))}
                >
                  <Trash2 className="size-4" />
                </Button>
                <AssignDialog item={t} source="template" taken={taken} />
              </Row>
            ))}
          {tab === 'plans' &&
            lists.plans.map((p) => (
              <Row key={p.id} item={p} badge={<Badge variant="warning">{p.groupName} · {p.lessonNumber}-dars kutilmoqda</Badge>}>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => removePlan(p.id).then(() => toast.success('Reja bekor qilindi'), (err) => toast.error(err?.data ?? "Bekor qilib bo'lmadi"))}
                >
                  <Trash2 className="size-4" /> Bekor qilish
                </Button>
              </Row>
            ))}
        </div>
      )}
    </div>
  )
}
