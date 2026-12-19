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
import { Kpi } from '@/shared/ui/metric'

const STATUS_LABEL = { lobby: 'Kutish zali', question: 'Davom etmoqda', reveal: 'Davom etmoqda', finished: 'Tugagan' }

function ChoiceButton({ selected, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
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
    <Card>
      <CardHeader>
        <CardTitle>
          Yangi jonli o'yin
        </CardTitle>
        <CardDescription>
          Mavzudagi savollar hamma o'quvchiga bir vaqtda chiqadi. Tez va to'g'ri javob — ko'proq ball, ketma-ket
          to'g'ri javoblarga bonus, oxirgi savol — 2× ball.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div>
          <div>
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
          <div>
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

        <div>
          <div>
            <Label>O'yin turi</Label>
            <div>
              <ChoiceButton selected={mode === 'solo'} onClick={() => setMode('solo')}>
                <User /> Yakka
              </ChoiceButton>
              <ChoiceButton selected={mode === 'team'} onClick={() => setMode('team')}>
                <Users /> Jamoaviy
              </ChoiceButton>
            </div>
          </div>
          {mode === 'team' && (
            <div>
              <Label>Jamoalar soni</Label>
              <div>
                {GAME_RULES.TEAM_COUNTS.map((n) => (
                  <ChoiceButton key={n} selected={teamCount === n} onClick={() => setTeamCount(n)}>
                    {n} ta
                  </ChoiceButton>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <Label>
            Har bir savolga vaqt
          </Label>
          <div>
            {GAME_RULES.DURATIONS.map((d) => (
              <ChoiceButton key={d} selected={durationSec === d} onClick={() => setDurationSec(d)}>
                {d} s
              </ChoiceButton>
            ))}
          </div>
        </div>

        <div>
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
      <ul>
        {games.map((g) => {
          const live = g.status !== 'finished'
          return (
            <li key={g.id}>
              <Link to={ROUTES.game(g.id)}>
                <div>
                  <p>{g.title}</p>
                  <p>
                    {g.groupName} · {g.mode === 'team' ? 'Jamoaviy' : 'Yakka'} · {g.playerCount} o'quvchi ·{' '}
                    {formatRelativeUz(new Date(g.createdAt).toISOString())}
                    {!live && g.winnerName && ` · G'olib: ${g.winnerName}`}
                  </p>
                </div>
                <Badge variant={live ? 'default' : 'secondary'}>{STATUS_LABEL[g.status]}</Badge>
                <ChevronRight  aria-hidden="true" />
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
      <Card>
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
    <Card>
      <CardContent>
        <div>
          <Badge variant="destructive">
            <span  aria-hidden="true" /> Jonli
          </Badge>
          <h2>{active.title}</h2>
          <p>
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


/** Who earned the most coins: this month (default, always) or this week. */
function CoinBoard() {
  const token = useAuthStore((s) => s.token)
  const [period, setPeriod] = useState('month')
  const data = useQuery(api.coinBoard.top, token ? { token, period } : 'skip')
  const rows = data?.rows ?? []

  const row = (r) => (
    <li key={r.studentId}>
      <span>{r.rank}</span>
      <span>
        <span>{r.name}</span>
        <span>{r.groupName}</span>
      </span>
      <span>
        <Coins  aria-hidden="true" /> {r.coins}
      </span>
    </li>
  )

  return (
    <section aria-label="Coin reytingi">
      <header>
        <div>
          <Trophy  aria-hidden="true" />
          <div>
            <h2>Coin reytingi</h2>
            <p>{period === 'month' ? 'Shu oy' : 'Shu hafta (dushanbadan)'} eng ko‘p coin yig‘ganlar</p>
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
        <p>Yuklanmoqda…</p>
      ) : rows.length === 0 ? (
        <p>{period === 'month' ? 'Shu oy' : 'Shu hafta'} hali coin berilmagan.</p>
      ) : (
        <ol>
          {rows.map(row)}
          {data.me && (
            <>
              <li>…</li>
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
    <div>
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
    <div>
      <CoinBoard />
      <div>
        <h2>Jonli o'yinlar</h2>
        <p>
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
