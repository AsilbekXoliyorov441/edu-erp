import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Building2, ChevronRight, Gamepad2, Play, User, Users } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Badge } from '@/shared/ui/badge'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { EmptyState } from '@/shared/ui/empty-state'
import { useAuthStore } from '@/entities/session/model/store'
import { useGroupStore } from '@/entities/group/model/store'
import { useTopics } from '@/entities/test/model/store'
import { useActiveGameForMe, useGameActions, useTeacherGames } from '@/entities/game/model/store'
import { GAME_RULES, ROLES, ROUTES } from '@/shared/config/constants'
import { formatRelativeUz } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { Kpi } from '@/shared/ui/metric'

const STATUS_LABEL = { lobby: 'Kutish zali', question: 'Davom etmoqda', reveal: 'Davom etmoqda', finished: 'Tugagan' }

function ChoiceButton({ selected, onClick, children, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'flex h-8 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors [&_svg]:size-[15px]',
        selected ? 'border-accent bg-accent-soft text-fg' : 'border-line bg-surface text-muted hover:border-line-strong hover:text-fg',
        className,
      )}
    >
      {children}
    </button>
  )
}

function CreateGameCard() {
  const navigate = useNavigate()
  const groups = useGroupStore((s) => s.items)
  const { items: topics } = useTopics()
  const { create } = useGameActions()

  const [groupId, setGroupId] = useState('')
  const [testId, setTestId] = useState('')
  const [mode, setMode] = useState('solo')
  const [teamCount, setTeamCount] = useState(2)
  const [durationSec, setDurationSec] = useState(GAME_RULES.DEFAULT_DURATION)
  const [creating, setCreating] = useState(false)

  const playableTopics = topics.filter((t) => t.questionCount > 0)

  const handleCreate = async () => {
    setCreating(true)
    try {
      const gameId = await create({ groupId, testId, mode, teamCount, durationSec })
      navigate(ROUTES.game(gameId))
    } catch (err) {
      toast.error(err.data ?? "O'yinni yaratib bo'lmadi")
    } finally {
      setCreating(false)
    }
  }

  return (
    <Card className="border-line bg-surface">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Yangi jonli o'yin
        </CardTitle>
        <CardDescription>
          Mavzudagi savollar hamma o'quvchiga bir vaqtda chiqadi. Tez va to'g'ri javob — ko'proq ball, ketma-ket
          to'g'ri javoblarga bonus, oxirgi savol — 2× ball.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 pt-0">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Guruh</Label>
            <Select value={groupId} onValueChange={setGroupId}>
              <SelectTrigger>
                <SelectValue placeholder="Guruhni tanlang" />
              </SelectTrigger>
              <SelectContent>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Mavzu</Label>
            <Select value={testId} onValueChange={setTestId}>
              <SelectTrigger>
                <SelectValue placeholder={playableTopics.length ? 'Mavzuni tanlang' : "Savolli mavzu yo'q"} />
              </SelectTrigger>
              <SelectContent>
                {playableTopics.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.title} • {t.questionCount} savol
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>O'yin turi</Label>
            <div className="grid grid-cols-2 gap-2">
              <ChoiceButton selected={mode === 'solo'} onClick={() => setMode('solo')}>
                <User className="size-4" /> Yakka
              </ChoiceButton>
              <ChoiceButton selected={mode === 'team'} onClick={() => setMode('team')}>
                <Users className="size-4" /> Jamoaviy
              </ChoiceButton>
            </div>
          </div>
          {mode === 'team' && (
            <div className="space-y-1.5">
              <Label>Jamoalar soni</Label>
              <div className="grid grid-cols-3 gap-2">
                {GAME_RULES.TEAM_COUNTS.map((n) => (
                  <ChoiceButton key={n} selected={teamCount === n} onClick={() => setTeamCount(n)}>
                    {n} ta
                  </ChoiceButton>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5">
            Har bir savolga vaqt
          </Label>
          <div className="grid grid-cols-4 gap-2 sm:max-w-md">
            {GAME_RULES.DURATIONS.map((d) => (
              <ChoiceButton key={d} selected={durationSec === d} onClick={() => setDurationSec(d)}>
                {d} s
              </ChoiceButton>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            onClick={handleCreate}
            disabled={!groupId || !testId || creating}
          >
            <Play /> O'yin xonasini ochish
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function GameHistory() {
  const games = useTeacherGames()
  if (games.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>So'nggi o'yinlar</CardTitle>
      </CardHeader>
      <ul className="border-t border-line">
        {games.map((g) => {
          const live = g.status !== 'finished'
          return (
            <li key={g.id} className="border-b border-line last:border-b-0">
              <Link to={ROUTES.game(g.id)} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-raised">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{g.title}</p>
                  <p className="truncate text-xs text-faint">
                    {g.groupName} · {g.mode === 'team' ? 'Jamoaviy' : 'Yakka'} · {g.playerCount} o'quvchi ·{' '}
                    {formatRelativeUz(new Date(g.createdAt).toISOString())}
                    {!live && g.winnerName && ` · G'olib: ${g.winnerName}`}
                  </p>
                </div>
                <Badge variant={live ? 'default' : 'secondary'}>{STATUS_LABEL[g.status]}</Badge>
                <ChevronRight className="size-4 text-faint" aria-hidden="true" />
              </Link>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function StudentGames() {
  const active = useActiveGameForMe()

  if (!active) {
    return (
      <Card className="border-line bg-surface">
        <CardContent>
          <EmptyState
            icon={Gamepad2}
            title="Hozircha jonli o'yin yo'q"
            description="Ustozingiz o'yin boshlaganda u shu yerda paydo bo'ladi — tayyor turing!"
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-accent/40">
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <Badge variant="destructive" className="w-fit">
            <span className="size-1.5 animate-pulse rounded-full bg-danger" aria-hidden="true" /> Jonli
          </Badge>
          <h2 className="text-xl font-semibold tracking-[-0.01em] text-fg">{active.title}</h2>
          <p className="text-sm text-muted">
            {active.mode === 'team' ? "Jamoaviy o'yin" : "Yakka o'yin"} · {active.status === 'lobby' ? 'boshlanishini kutmoqda' : 'davom etmoqda'}.
            Tez va to'g'ri javob ko'proq ball beradi, oxirgi savol 2 barobar.
          </p>
        </div>
        <Button asChild size="lg">
          <Link to={ROUTES.game(active.id)}>
            <Play /> O'yinga qo'shilish
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

/** The shared 3D town: one row with what it is and the way in. */
function TownCard() {
  return (
    <Link
      to={ROUTES.TOWN}
      className="group relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-2xl bg-brand px-6 py-5 text-on-brand transition-colors hover:bg-brand-hover"
    >
      <svg aria-hidden="true" viewBox="0 0 240 80" className="pointer-events-none absolute right-40 bottom-0 h-20 text-white/15 max-md:hidden">
        <path fill="currentColor" d="M0 80V52h18V34h22v46h10V20h26v60h8V44h20v36h12V10h28v70h10V40h18v40h14V28h22v52z" />
      </svg>
      <div className="relative flex min-w-0 items-start gap-3">
        <Building2 className="mt-0.5 size-5 shrink-0 text-white/85" strokeWidth={1.75} aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <h2 className="text-lg font-semibold">Shaharcha</h2>
          <p className="max-w-xl text-sm text-white/80">
            Coinga hovli oling, uy quring, mashina sotib oling. Markazdagi hamma bitta 3D shaharda yashaydi.
          </p>
        </div>
      </div>
      <span className="relative inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-sm font-semibold text-brand-deep">
        Shaharchaga kirish <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  )
}

/** The teacher's game record in four figures. */
function GameStats() {
  const games = useTeacherGames()
  if (games.length === 0) return null
  const finished = games.filter((g) => g.status === 'finished')
  const players = games.reduce((s, g) => s + (g.playerCount ?? 0), 0)
  const team = games.filter((g) => g.mode === 'team').length
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi label="O'tkazilgan o'yinlar" value={finished.length} note={games.length > finished.length ? `${games.length - finished.length} tasi hozir ochiq` : 'Ochiq o‘yin yo‘q'} />
      <Kpi label="Ishtirokchilar" value={players} note="barcha o'yinlarda jami" />
      <Kpi label="O'rtacha ishtirok" value={Math.round(players / games.length)} unit="o'quvchi" note="bir o'yinga" />
      <Kpi label="Jamoaviy / yakka" value={`${team} / ${games.length - team}`} />
    </div>
  )
}

export function GamesPage() {
  const role = useAuthStore((s) => s.role)

  return (
    <div className="flex flex-col gap-6">
      <TownCard />
      <div>
        <h2 className="text-base font-semibold text-fg">Jonli o'yinlar</h2>
        <p className="text-sm text-muted">
          Butun guruh bilan real vaqtda viktorina — darsni o'yin orqali mustahkamlang.
        </p>
      </div>
      {role === ROLES.TEACHER ? (
        <>
          <GameStats />
          <CreateGameCard />
          <GameHistory />
        </>
      ) : (
        <StudentGames />
      )}
    </div>
  )
}
