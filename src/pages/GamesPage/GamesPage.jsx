import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ChevronRight, Coins, Gamepad2, Play, Trophy, User, Users } from 'lucide-react'
import { useQuery } from 'convex/react'
import { api } from '@convex/_generated/api'
import { Segmented } from '@/shared/ui/page'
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

const MEDAL = ['bg-coin text-on-accent', 'bg-control text-fg', 'bg-warn-soft text-warn']

/** Who earned the most coins: this month (default, always) or this week. */
function CoinBoard() {
  const token = useAuthStore((s) => s.token)
  const userId = useAuthStore((s) => s.userId)
  const [period, setPeriod] = useState('month')
  const data = useQuery(api.coinBoard.top, token ? { token, period } : 'skip')
  const rows = data?.rows ?? []

  const row = (r) => (
    <li key={r.studentId} className={cn('flex items-center gap-3 px-5 py-2.5', r.studentId === userId && 'bg-accent-soft/60')}>
      <span className={cn('num flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold', MEDAL[r.rank - 1] ?? 'bg-raised text-muted')}>{r.rank}</span>
      <span className="min-w-0 grow">
        <span className="block truncate text-sm font-semibold text-fg">{r.name}</span>
        <span className="block truncate text-xs text-faint">{r.groupName}</span>
      </span>
      <span className="num flex shrink-0 items-center gap-1 text-sm font-bold text-coin">
        <Coins className="size-4" aria-hidden="true" /> {r.coins}
      </span>
    </li>
  )

  return (
    <section aria-label="Coin reytingi" className="overflow-hidden rounded-2xl border border-line bg-surface">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <Trophy className="size-5 text-coin" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-fg">Coin reytingi</h2>
            <p className="text-xs text-faint">{period === 'month' ? 'Shu oy' : 'Shu hafta (dushanbadan)'} eng ko‘p coin yig‘ganlar</p>
          </div>
        </div>
        <Segmented
          label="Davr"
          size="sm"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'month', label: 'Oylik' },
            { value: 'week', label: 'Haftalik' },
          ]}
        />
      </header>
      {data === undefined ? (
        <p className="px-5 pb-5 text-sm text-muted">Yuklanmoqda…</p>
      ) : rows.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-muted">{period === 'month' ? 'Shu oy' : 'Shu hafta'} hali coin berilmagan.</p>
      ) : (
        <ol className="divide-y divide-line border-t border-line">
          {rows.map(row)}
          {data.me && (
            <>
              <li className="px-5 py-1 text-center text-xs text-faint">…</li>
              {row(data.me)}
            </>
          )}
        </ol>
      )}
    </section>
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
      <CoinBoard />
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
