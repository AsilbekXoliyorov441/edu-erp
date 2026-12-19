import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Building2,
  Car as CarIcon,
  Gift,
  Hammer,
  Home,
  Loader2,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Users,
  X,
} from 'lucide-react'
import { AnimatedNumber } from '@/shared/ui/animated-number'
import { playSound, unlockAudio } from '@/shared/lib/sound/gameSounds'
import { useTown, useTownActions, useTownQuiz } from '@/entities/town/model/store'
import { ROUTES } from '@/shared/config/constants'
import {
  HOUSE_STYLES,
  PLAYER_COLORS,
  PLOT_BY_ID,
  STOP_BY_ID,
  LEARN,
  TOWN,
  TOWN_PLOTS,
  BUILDING_KINDS,
  UPGRADE_PATH,
  upgradeOf,
  DISTRICTS,
  PLOT_SIZES,
  INCOME_CAP_H,
  SHOP_ITEMS,
  carIncomePerHour,
  pendingCarIncome,
  nextStage,
  pendingIncome,
  stageCost,
  formatMoney,
} from '@/shared/config/town'
import { SoundToggle } from '@/pages/GamePage/gameUi'
import { TownScene } from '@/pages/TownPage/scene/TownScene'
import { CarShop } from '@/pages/TownPage/CarShop'
import { QuizModal } from '@/pages/TownPage/QuizModal'
import { LibraryPanel } from '@/pages/TownPage/LibraryPanel'
import { BuildPlanner } from '@/pages/TownPage/BuildPlanner'
import { IslamicBank } from '@/pages/TownPage/IslamicBank'
import { DayClock } from '@/pages/TownPage/DayClock'
import { BuyListedPlot, MarketPanel, SellPlotBox } from '@/pages/TownPage/MarketPanel'
import { InsuranceBox } from '@/pages/TownPage/InsuranceBox'
import { TownDealBanner } from '@/widgets/TownDealBanner/TownDealBanner'
import { MiniMap, WalkTouchControls } from '@/pages/TownPage/drive/DriveHud'
import { useDriveKeys, useIsTouch } from '@/pages/TownPage/drive/useDriveKeys'
import { useWalk } from '@/pages/TownPage/drive/walkState'
import { detectGpu } from '@/pages/TownPage/scene/gpu'
import { useClockStore } from '@/pages/TownPage/scene/dayNight'

const QUALITY_KEY = 'coin-system:town-quality'
const QUALITIES = [
  { id: 'low', label: 'Past' },
  { id: 'medium', label: "O'rta" },
  { id: 'high', label: 'Yuqori' },
]

const PUBLIC_INFO = {
  park: "Shaharning yuragi — favvora, skameykalar va gullar. Bu yerda hamma uchrashadi.",
  bank: 'Foizsiz, halol moliya: sherikchilik sarmoyasi, qarzi hasana va zakot.',
  choyxona: "Osh va choy — kuch to'plang: kutubxonada pul ×1.5 ko'proq!",
  supermarket: "Qurilish to'plami oling — keyingi qurilish bosqichi 25% arzon.",
  restaurant: "Oilaviy kechki ovqat — taksi daromadi +25%.",
  library: "Bilim — boylik! Bu yerda ustozingiz bergan mavzulardan savol yechib pul ishlaysiz.",
}

/** Quality to start with: always "low" without a graphics card; otherwise the player's last
 * choice, or "medium". */
function readQuality() {
  if (detectGpu().software) return 'low'
  try {
    const saved = localStorage.getItem(QUALITY_KEY)
    if (saved) return saved
  } catch {
    // no storage: fall through to the device check
  }
  // weak phones (little memory or few cores) start on low; the player can still raise it
  const mem = navigator.deviceMemory
  const cores = navigator.hardwareConcurrency
  const phone = window.matchMedia?.('(pointer: coarse)').matches
  if (phone && ((mem && mem <= 4) || (cores && cores <= 4))) return 'low'
  return 'medium'
}

function useAction(fn) {
  const [busy, setBusy] = useState(false)
  const run = async (...args) => {
    setBusy(true)
    try {
      return await fn(...args)
    } catch (err) {
      toast.error(err?.data ?? 'Xatolik yuz berdi')
      playSound('wrong')
      return undefined
    } finally {
      setBusy(false)
    }
  }
  return [run, busy]
}

function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}

function Glass({ children }) {
  return (
    <div>
      {children}
    </div>
  )
}

function HudButton({ onClick, children, title, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

/** A big thumb-sized button in the phone dock. */
function DockButton({ onClick, icon, label, disabled = false, badge = null }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
    >
      <span>{icon}</span>
      <span>{label}</span>
      {badge && <span>{badge}</span>}
    </button>
  )
}

/* ---------------------------------------------------------------- join ---------------- */

function JoinCard() {
  const actions = useTownActions()
  const [nickname, setNickname] = useState('')
  const [color, setColor] = useState(PLAYER_COLORS[5])
  const valid = TOWN.NICKNAME_RE.test(nickname.trim())
  const [join, joining] = useAction(async () => {
    await actions.join(nickname.trim(), color)
    playSound('fanfare')
  })

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
    >
      <Glass>
        <div>
          <div>
            <Building2 />
          </div>
          <h2>Shaharchaga xush kelibsiz!</h2>
          <p>
            Hovli sotib oling, uy quring, mashina oling. Boshlash uchun sizga <b>{formatMoney(TOWN.START_MONEY)}</b> beriladi.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (valid) join()
          }}
        >
          <label>
            <span>Username</span>
            <div>
              <span>@</span>
              <input
                autoFocus
                value={nickname}
                onChange={(e) => setNickname(e.target.value.replace(/\s/g, ''))}
                maxLength={16}
                placeholder="masalan: ali_2010"
              />
            </div>
            <span>3–16 ta lotin harf, raqam yoki _</span>
          </label>
          <div>
            <span>Rangingiz</span>
            <div>
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={c}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
          <motion.button
            type="submit"
            disabled={!valid || joining}
            whileTap={{ scale: 0.97 }}
          >
            {joining ? <Loader2 /> : <Home />} Shaharchaga kirish
          </motion.button>
        </form>
      </Glass>
    </motion.div>
  )
}

/* ---------------------------------------------------------------- panels -------------- */


function fmtLeft(ms) {
  const min = Math.ceil(ms / 60_000)
  return min >= 60 ? `${Math.floor(min / 60)} soat ${min % 60} daq` : `${min} daq`
}

/** Choyxona / supermarket / restaurant: boosts for sale. */
function ShopItems({ place, me }) {
  const actions = useTownActions()
  const now = useNow(1000)
  const [buy, busy] = useAction(async (id) => {
    await actions.buyItem(id)
    playSound('cash')
    toast.success(`${SHOP_ITEMS[id].icon} ${SHOP_ITEMS[id].name} — ishtaha bilan!`)
  })
  const items = Object.entries(SHOP_ITEMS).filter(([, it]) => it.place === place)
  const active =
    place === 'supermarket'
      ? me.builderKits > 0 && `🧰 Sizda ${me.builderKits} ta qurilish to'plami`
      : me.scholarUntil > now && `📚 Kutubxona ×1.5: yana ${fmtLeft(me.scholarUntil - now)}`
  return (
    <div>
      {active && <p>{active}</p>}
      {items.map(([id, it]) => (
        <div key={id}>
          <span>{it.icon}</span>
          <div>
            <p>{it.name}</p>
            <p>{it.desc}</p>
          </div>
          <button type="button" disabled={busy || me.money < it.price} onClick={() => buy(id)}>
            {formatMoney(it.price)}
          </button>
        </div>
      ))}
    </div>
  )
}

/** The owner's view of their plot: plan → staged construction → income. */
function MyBuilding({ town, owned, plotId, onQuiz, onPlan }) {
  const actions = useTownActions()
  const now = useNow(1000)
  const me = town.me
  const kind = owned.kind ?? 'house'
  const k = BUILDING_KINDS[kind]
  const design = k.designs.find((d) => d.id === owned.design)
  const planned = owned.floors > 0 || !!owned.design
  const [build, building] = useAction(() => onQuiz('build', plotId))
  const [collect, collecting] = useAction(() => onQuiz('collect', plotId))
  const [restyle] = useAction((style) => actions.setStyle(plotId, style))
  const [upgrade, upgrading] = useAction(() => actions.upgradeKind(plotId))
  const cooldownLeft = Math.max(0, Math.ceil(((me.buildCooldownUntil ?? 0) - now) / 1000))

  if (!planned) {
    return (
      <div>
        <p>Bu hovli bo'sh. Avval nima qurishni tanlang: uy, do'kon, turar-joy yoki biznes markaz.</p>
        <button type="button" onClick={onPlan}>
          🏗️ Nima quramiz? — loyihani tanlash
        </button>
        <InsuranceBox plotId={plotId} owned={owned} money={me.money} />
        <SellPlotBox plotId={plotId} owned={owned} />
      </div>
    )
  }

  const maxed = owned.floors >= k.maxFloors
  const upNext = maxed ? upgradeOf(PLOT_BY_ID[plotId], kind, owned.floors) : null
  const stage = nextStage(kind, owned.floors)
  const kit = me.builderKits > 0
  const cost = Math.round(stageCost(kind, owned.floors) * (kit ? 0.75 : 1))
  const pending = pendingIncome(kind, owned.floors, owned.lastCollectAt, now)

  return (
    <div>
      <div>
        <span>{k.icon}</span>
        <div>
          <p>
            {k.name} • {design?.name ?? 'Klassik'}
          </p>
          <p>
            {owned.floors} / {k.maxFloors} qavat
          </p>
        </div>
        <button type="button" onClick={onPlan}>
          🎨 Dizayn
        </button>
      </div>
      <div>
        <motion.div  animate={{ width: `${(owned.floors / k.maxFloors) * 100}%` }} />
      </div>

      {k.income > 0 && owned.floors > 0 && (
        <div>
          <div>
            <span>💰 To'plangan daromad</span>
            <span>{formatMoney(k.income * owned.floors)}/soat</span>
          </div>
          <p>{formatMoney(pending)}</p>
          <button type="button" onClick={collect} disabled={collecting || pending < 100}>
            {collecting ? <Loader2 /> : '🧮'} Yig'ish — hisobchi savoli
          </button>
          <p>To'g'ri javob — hammasi, xato — yarmi. {INCOME_CAP_H} soatdan ortig'i yig'ilmaydi.</p>
        </div>
      )}

      {maxed && upNext ? (
        <div>
          <p>
            🏆 {k.name} to'liq qurildi — {owned.floors} qavat! Endi uni {BUILDING_KINDS[upNext.kind].icon} {BUILDING_KINDS[upNext.kind].name.toLowerCase()}ga aylantirib, {BUILDING_KINDS[upNext.kind].maxFloors} qavatgacha davom ettirishingiz mumkin
            {BUILDING_KINDS[upNext.kind].income ? ` (har qavat ${formatMoney(BUILDING_KINDS[upNext.kind].income)}/soat daromad)` : ''}.
          </p>
          <button type="button" onClick={upgrade} disabled={upgrading}>
            {upgrading ? <Loader2 /> : '⬆️'} {BUILDING_KINDS[upNext.kind].name}ga aylantirish
          </button>
        </div>
      ) : maxed ? (
        <p>
          🏆 Bino eng baland darajaga yetdi — {k.maxFloors} qavat!
          {UPGRADE_PATH[kind] && " Kichik hovlida bundan baland qurib bo'lmaydi — o'rta yoki katta hovli oling."}
        </p>
      ) : (
        <div>
          <div>
            <p>
              🏗️ {stage}-bosqich: +{Math.min(k.step, k.maxFloors - owned.floors)} qavat
            </p>
            <p>
              {LEARN.examQuestions(stage)} ta savol, kamida {LEARN.examNeed(stage)} tasi to'g'ri bo'lsin. Yiqilsangiz pul ketmaydi.
              {kit && " 🧰 Qurilish to'plami: −25%"}
            </p>
          </div>
          <button type="button" onClick={build} disabled={me.money < cost || building || cooldownLeft > 0}>
            {building ? <Loader2 /> : <Hammer />}
            {cooldownLeft > 0 ? `Qayta urinish: ${cooldownLeft} s` : `Imtihon • ${formatMoney(cost)}`}
          </button>
          {me.money < cost && (
            <button type="button" onClick={() => onQuiz('library')}>
              Yana {formatMoney(cost - me.money)} kerak — 📚 kutubxonada ishlang
            </button>
          )}
        </div>
      )}

      <InsuranceBox plotId={plotId} owned={owned} money={me.money} />
      <SellPlotBox plotId={plotId} owned={owned} />
      {kind === 'house' && owned.floors > 0 && (owned.design ?? 'classic') !== 'modern' && owned.design !== 'villa' && (
        <div>
          <p>Rang</p>
          <div>
            {HOUSE_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                title={st.name}
                onClick={() => restyle(st.id)}
                style={{ background: `linear-gradient(135deg, ${st.wall} 60%, ${st.roof} 60%)` }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function PlotPanel({ town, plotId, onClose, onQuiz, onPlan }) {
  const actions = useTownActions()
  const plot = PLOT_BY_ID[plotId]
  const owned = town.plots.find((p) => p.plotId === plotId) ?? null
  const isMine = owned && owned.ownerId === town.me.id
  const money = town.me.money

  const [buy, buying] = useAction(async () => {
    await actions.buyPlot(plotId)
    playSound('cash')
    toast.success(`№${plot.number} hovli endi sizniki! Endi nima qurishni tanlang 🏗️`)
  })
  const [study, studying] = useAction(() => onQuiz('library'))

  if (!plot) return null

  let body
  if (plot.public) {
    const kind = plot.public.kind
    body = (
      <div>
        <p>{PUBLIC_INFO[kind]}</p>
        {kind === 'library' && (
          <>
            <button type="button" onClick={study} disabled={studying}>
              {studying ? <Loader2 /> : '📚'} Savol yechib pul ishlash
            </button>
            <p>
              Yangi savol — {formatMoney(LEARN.NEW_REWARD)}, takror — {formatMoney(LEARN.REPEAT_REWARD)}, ketma-ket to'g'ri javoblarga bonus.
            </p>
          </>
        )}
        {kind === 'bank' && <IslamicBank me={town.me} economy={town.economy} />}
        {(kind === 'choyxona' || kind === 'supermarket' || kind === 'restaurant') && <ShopItems place={kind} me={town.me} />}
      </div>
    )
  } else if (!owned) {
    const enough = money >= plot.price
    body = (
      <div>
        <div>
          <Stat label="Joylashuv" value={plot.row === 'F' ? 'Asosiy ko\'cha' : "Orqa ko'cha"} />
          <Stat label="Maydon" value={`${plot.w}×${plot.d} m`} />
        </div>
        <p>Bu yerga uy, do'kon, turar-joy yoki 100 qavatli biznes markaz qurish mumkin.</p>
        <button type="button" onClick={buy} disabled={!enough || buying}>
          {buying ? <Loader2 /> : '🏡'} Sotib olish • {formatMoney(plot.price)}
        </button>
        {!enough && <p>Yana {formatMoney(plot.price - money)} kerak</p>}
      </div>
    )
  } else if (!isMine) {
    const k = BUILDING_KINDS[owned.kind ?? 'house']
    body = (
      <div>
        <div>
          <Stat label="Egasi" value={`@${owned.ownerName}`} />
          <Stat label={`${k.icon} ${k.name}`} value={owned.floors ? `${owned.floors} qavatli` : 'Poydevor'} />
        </div>
        {owned.salePrice && <BuyListedPlot plotId={plotId} owned={owned} money={money} />}
      </div>
    )
  } else {
    body = <MyBuilding town={town} owned={owned} plotId={plotId} onQuiz={onQuiz} onPlan={onPlan} />
  }

  const title = plot.public ? plot.public.name : `Hovli №${plot.number}`
  return (
    <motion.div
      key={plotId}
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
    >
      <Glass>
        <div>
          <div>
            <p>{title}</p>
            {owned && (
              <p>
                <span  style={{ background: owned.ownerColor }} />
                {isMine ? 'Sizning hovlingiz' : `@${owned.ownerName}`}
              </p>
            )}
            {!owned && !plot.public && <p>Sotuvda</p>}
            {!plot.public && (
              <p>
                <span  style={{ background: DISTRICTS[plot.district].color }} />
                {DISTRICTS[plot.district].name} • {PLOT_SIZES[plot.size].name} {plot.w}×{plot.d} m
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} aria-label="Yopish">
            <X />
          </button>
        </div>
        {body}
      </Glass>
    </motion.div>
  )
}

function Stat({ label, value }) {
  return (
    <div>
      <p>{label}</p>
      <p>{value}</p>
    </div>
  )
}

function Residents({ town, onPick }) {
  const list = [...town.players].sort((a, b) => b.floors - a.floors || b.learnCorrect - a.learnCorrect || b.plots - a.plots)
  return (
    <Glass>
      <p>
        <Users /> Aholi • {town.players.length}
      </p>
      <div>
        {list.map((p, i) => {
          const firstPlot = town.plots
            .filter((x) => x.ownerId === p.id)
            .map((x) => PLOT_BY_ID[x.plotId])
            .sort((a, b) => a.number - b.number)[0]
          return (
            <button
              key={p.id}
              type="button"
              disabled={!firstPlot}
              onClick={() => firstPlot && onPick(firstPlot.id)}
            >
              <span>{i + 1}</span>
              <span  style={{ background: p.color }} />
              <span>@{p.nickname}</span>
              <span>
                🧠{p.learnCorrect} {p.plots}🏡 {p.floors}🧱 {p.car ? '🚗' : ''}
              </span>
            </button>
          )
        })}
      </div>
    </Glass>
  )
}

/* ---------------------------------------------------------------- page ---------------- */

export function TownPage() {
  const town = useTown()
  const actions = useTownActions()
  const sceneRef = useRef(null)
  const [mobileMenu, setMobileMenu] = useState(false)
  // no graphics card: low quality (above) and day all the time
  useEffect(() => {
    if (!detectGpu().software) return
    useClockStore.getState().setNoNight(true)
    toast.info("Video karta topilmadi — o'yin past sifatda ishlaydi, tun rejimi o'chirildi", { id: 'town-gpu' })
  }, [])
  // the city is prepared behind a loading screen first, so it doesn't stutter afterwards
  const [sceneReady, setSceneReady] = useState(false)
  const markReady = useCallback(() => setSceneReady(true), [])
  useEffect(() => {
    // never keep anyone waiting longer than this
    const id = setTimeout(() => setSceneReady(true), 12000)
    return () => clearTimeout(id)
  }, [])
  const rootRef = useRef(null)
  const [selectedId, setSelectedId] = useState(null)
  const [quality, setQuality] = useState(readQuality)
  const [carShop, setCarShop] = useState(false)
  const [showResidents, setShowResidents] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  // walking around on foot (purely local — nothing is sent to the server while walking)
  const [walking, setWalking] = useState(null)
  const walkDoor = useWalk((st) => st.door)
  const walkInside = useWalk((st) => st.inside)
  const walkNearLift = useWalk((st) => st.nearLift)
  const [liftOpen, setLiftOpen] = useState(false)
  const walkAsk = useWalk((st) => st.ask)
  // E: go in / come out through a door, or call the lift
  useEffect(() => {
    if (!walking) return undefined
    const onKey = (e) => {
      if (e.code !== 'KeyE' || e.repeat) return
      const st = useWalk.getState()
      if (st.inside && st.nearLift) setLiftOpen(true)
      else if (st.door && st.inside) st.ask({ type: 'exit' })
      else if (st.door) st.ask({ type: 'enter', id: st.door })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [walking])
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [planFor, setPlanFor] = useState(null)
  const [marketOpen, setMarketOpen] = useState(false)
  const isTouch = useIsTouch()
  const now = useNow(1000)
  const quiz = useTownQuiz()
  const quizOpen = !!quiz
  useDriveKeys(!!walking && !quizOpen)

  useEffect(() => {
    const unlock = unlockAudio()
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
      document.body.style.cursor = ''
    }
  }, [])

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const [claim, claiming] = useAction(async () => {
    await actions.claimBonus()
    playSound('cash')
    toast.success(`+${formatMoney(TOWN.DAILY_BONUS)} kunlik bonus!`)
  })

  const changeQuality = (q) => {
    setQuality(q)
    try {
      localStorage.setItem(QUALITY_KEY, q)
    } catch {
      /* noop */
    }
  }

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else rootRef.current?.requestFullscreen?.()
  }

  const me = town?.me
  const myFirstPlot = me
    ? town.plots
        .filter((p) => p.ownerId === me.id)
        .map((p) => PLOT_BY_ID[p.plotId])
        .sort((a, b) => a.number - b.number)[0]
    : null
  const bonusReady = me && now >= me.nextBonusAt
  const bonusIn = me ? Math.max(0, me.nextBonusAt - now) : 0
  const freePlots = TOWN_PLOTS.filter((p) => !p.public).length - (town?.plots.length ?? 0)

  const pick = useCallback(
    (id) => {
      if (id) playSound('select')
      setSelectedId(id)
    },
    [setSelectedId],
  )

  const listingCount = me
    ? town.plots.filter((p) => p.salePrice && p.ownerId !== me.id).length +
      town.players.filter((p) => p.carSalePrice && p.id !== me.id).length
    : 0

  // "Your plot sold!" — announce sales that happen while the page is open.
  const seenSales = useRef(null)
  const sales = me?.sales
  useEffect(() => {
    if (!sales) return
    if (seenSales.current === null) {
      seenSales.current = new Set(sales.map((x) => x.id))
      return
    }
    for (const sale of sales) {
      if (seenSales.current.has(sale.id)) continue
      seenSales.current.add(sale.id)
      playSound('cash')
      toast.success(`🤝 @${sale.buyer} sizdan ${sale.label} ni ${formatMoney(sale.price)} ga sotib oldi!`)
    }
  }, [sales])

  const startQuiz = (kind, plotId, topicKey) =>
    actions.quizStart(kind, plotId, topicKey).catch((err) => {
      toast.error(err?.data ?? "Boshlab bo'lmadi")
    })

  // A car is an asset now: it earns every hour and the owner collects it.
  const carPending = me?.car ? pendingCarIncome(me.car.model, me.carCollectAt, now) : 0
  const [collectCar, collectingCar] = useAction(async () => {
    const amount = await actions.collectCarIncome()
    playSound('cash')
    toast.success(`🚗 Mashina daromadi: +${formatMoney(amount)}`)
  })
  const onCarClick = () => {
    if (!me.car) setCarShop(true)
    else if (carPending >= 100) collectCar()
    else toast(`🚗 Mashinangiz soatiga ${formatMoney(carIncomePerHour(me.car.model))} ishlaydi — keyinroq yig'ing`)
  }
  const carLabel = !me?.car ? 'Mashina' : carPending >= 100 ? `+${formatMoney(carPending)}` : "Yig'ilmoqda"

  /** Get out and walk: from your own house, or from the centre of town. */
  const startWalk = () => {
    const stop = myFirstPlot ? STOP_BY_ID[myFirstPlot.id] : null
    const spawn = stop ? { x: stop.walkX ?? stop.x, z: stop.walkZ ?? stop.z, heading: stop.walkZ > stop.z ? 0 : Math.PI } : { x: 0, z: 30, heading: Math.PI }
    setSelectedId(null)
    setShowResidents(false)
    setMobileMenu(false)
    setWalking({ spawn, color: me.color })
    toast("🚶 Piyoda! Yurish: ↑ / W, burilish: ← → / A D, yugurish: Shift")
  }

  /** Select a plot and fly the camera to it. */
  const focus = (id) => {
    pick(id)
    sceneRef.current?.flyTo(id)
  }

  // the phone menu's buttons
  const runMenu = (key) => {
    setMobileMenu(false)
    if (key === 'walk') startWalk()
    else if (key === 'cars') setCarShop(true)
    else if (key === 'home') {
      if (myFirstPlot) focus(myFirstPlot.id)
      else sceneRef.current?.home()
    } else if (key === 'tour') sceneRef.current?.tour()
    else if (key === 'market') setMarketOpen(true)
    else if (key === 'people') setShowResidents((v) => !v)
    else if (key === 'full') toggleFullscreen()
  }

  return (
    <div
      ref={rootRef}
    >
      <Suspense fallback={null}>
        {town !== undefined && (
          <TownScene
            ref={sceneRef}
            town={town}
            selectedId={selectedId}
            onSelect={pick}
            quality={quality}
            showcase={!me}
            walk={walking}
            key={me ? 'play' : 'showcase'}
            onReady={markReady}
          />
        )}
      </Suspense>

      {town === undefined && (
        <div>
          <Loader2 />
          <p>Shaharcha yuklanmoqda…</p>
        </div>
      )}
      <AnimatePresence>
        {town !== undefined && !sceneReady && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p>🏙️</p>
            <p>Shahar tayyorlanmoqda…</p>
            <div>
              <motion.div  initial={{ width: '4%' }} animate={{ width: '96%' }} transition={{ duration: 6, ease: 'easeOut' }} />
            </div>
            <p>Binolar, yo'llar va chiroqlar oldindan yuklanmoqda — keyin o'yin silliq ishlaydi.</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* top bar */}
      <div>
        <div>
          <Link
            to={ROUTES.GAMES}
            aria-label="Orqaga"
          >
            <ArrowLeft />
          </Link>
          {me && (
            <Glass>
              <span  style={{ background: me.color }} />
              <span>@{me.nickname}</span>
              <span />
              <span>
                <AnimatedNumber value={me.money} formatter={formatMoney} />
              </span>
              {me.scholarUntil > now && <span title="Kutubxona ×1.5">🍛</span>}
              {me.builderKits > 0 && <span title="Qurilish to'plami">🧰{me.builderKits}</span>}
            </Glass>
          )}
        </div>
        {me && !walking && (
          <div>
            <DayClock staff={!!town.viewer?.staff} />
            <SoundToggle />
          </div>
        )}
        {me && !walking && (
          <div>
            <HudButton onClick={() => setLibraryOpen(true)} title="Kutubxona: savol yechib pul ishlash">
              📚 <span>Kutubxona</span>
            </HudButton>
            <HudButton
              onClick={onCarClick}
              disabled={collectingCar}
              title={me.car ? "Mashina daromadini yig'ish" : 'Mashina sotib oling — u har soat daromad keltiradi'}
            >
              🚗 <span>{carLabel}</span>
            </HudButton>
            <HudButton onClick={startWalk} title="Piyoda shaharni aylanish">
              🚶 <span>Piyoda</span>
            </HudButton>
            <HudButton onClick={claim} disabled={!bonusReady || claiming} title="Kunlik bonus">
              <Gift />
              {bonusReady ? `+${formatMoney(TOWN.DAILY_BONUS)}` : `${Math.ceil(bonusIn / 3_600_000)} soat`}
            </HudButton>
            <HudButton onClick={() => setCarShop(true)} title="Avtosalon">
              <CarIcon /> <span>Avtosalon</span>
            </HudButton>
            <HudButton
              onClick={() => {
                if (myFirstPlot) focus(myFirstPlot.id)
                else sceneRef.current?.home()
              }}
              title={myFirstPlot ? 'Mening uyim' : 'Shahar markazi'}
            >
              <Home /> <span>{myFirstPlot ? 'Uyim' : 'Markaz'}</span>
            </HudButton>
            <HudButton onClick={() => sceneRef.current?.tour()} title="Yangi O'zbekiston: bog', monument, stadion, bolalar bog'i, masjid">
              🏛️ <span>Yangi O'zbekiston</span>
            </HudButton>
            <HudButton onClick={() => setMarketOpen(true)} title="Bozor: o'yinchilar sotayotgan hovli va mashinalar">
              🏷️ <span>Bozor</span>
              {listingCount > 0 && <span>{listingCount}</span>}
            </HudButton>
            <HudButton onClick={() => setShowResidents((v) => !v)} active={showResidents} title="Aholi">
              <Users />
            </HudButton>
            <div>
              {QUALITIES.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => changeQuality(q.id)}
                  title={`Grafika: ${q.label}`}
                >
                  {q.label}
                </button>
              ))}
            </div>
            <DayClock staff={!!town.viewer?.staff} />
            <SoundToggle />
            <HudButton onClick={toggleFullscreen} title="To'liq ekran">
              {fullscreen ? <Minimize2 /> : <Maximize2 />}
            </HudButton>
          </div>
        )}
      </div>

      {/* an open sale / purchase — the town covers the page on phones, so show it here too */}
      {me && (
        <div>
          <TownDealBanner compact />
        </div>
      )}

      {/* walking HUD */}
      {me && walking && (
        <>
          <div>
            <div>
              <SoundToggle />
              <HudButton
                onClick={() => {
                  setLiftOpen(false)
                  setWalking(null)
                }}
                title="Piyoda rejimidan chiqish">
                <X /> Chiqish
              </HudButton>
            </div>
          </div>
          <div>
            <MiniMap trip={null} />
          </div>
          {/* doors, floors and the lift */}
          <div>
            {walkInside && (
              <Glass>
                🏢 {walkInside.floor === 0 ? 'Birinchi qavat' : `${walkInside.floor + 1}-qavat`} <span>/ {walkInside.floors}</span>
              </Glass>
            )}
            <div>
              {walkDoor && !walkInside && (
                <button type="button" onClick={() => walkAsk({ type: 'enter', id: walkDoor })}>
                  🚪 Ichkariga kirish {!isTouch && <span>(E)</span>}
                </button>
              )}
              {walkDoor && walkInside && (
                <button type="button" onClick={() => walkAsk({ type: 'exit' })}>
                  🚪 Tashqariga chiqish {!isTouch && <span>(E)</span>}
                </button>
              )}
              {walkInside && walkNearLift && (
                <button type="button" onClick={() => setLiftOpen(true)}>
                  🛗 Lift {!isTouch && <span>(E)</span>}
                </button>
              )}
            </div>
          </div>
          <AnimatePresence>
            {liftOpen && walkInside && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}  onClick={() => setLiftOpen(false)}>
                <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} onClick={(e) => e.stopPropagation()}>
                  <p>🛗 Qaysi qavatga?</p>
                  <div>
                    {Array.from({ length: walkInside.floors }, (_, f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          setLiftOpen(false)
                          walkAsk({ type: 'floor', floor: f })
                        }}
                      >
                        {f === 0 ? '1 🚪' : f + 1}
                      </button>
                    ))}
                  </div>
                  <p>Derazaga yaqin borib shaharga qarang 🏙️</p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
          {isTouch ? (
            <WalkTouchControls />
          ) : (
            <Glass>
              <p>🚶 Piyoda</p>
              <p><b>W / ↑</b> yurish • <b>S / ↓</b> orqaga</p>
              <p><b>A D / ← →</b> burilish • <b>Shift</b> yugurish</p>
              <p><b>E</b> eshik / lift</p>
            </Glass>
          )}
        </>
      )}

      {/* phones: the main actions in a dock at the bottom, the rest in a menu */}
      {me && !walking && !selectedId && (
        <div>
          <div>
            <DockButton onClick={() => setLibraryOpen(true)} icon="📚" label="Kutubxona" />
            <DockButton
              onClick={onCarClick}
              disabled={collectingCar}
              icon="🚗"
              label={carLabel}
            />
            <DockButton onClick={startWalk} icon="🚶" label="Piyoda" />
            <DockButton
              onClick={claim}
              disabled={!bonusReady || claiming}
              icon="🎁"
              label={bonusReady ? 'Bonus' : `${Math.ceil(bonusIn / 3_600_000)} soat`}
            />
            <DockButton onClick={() => setMobileMenu(true)} icon="☰" label="Menyu" badge={listingCount > 0 ? listingCount : null} />
          </div>
        </div>
      )}
      <AnimatePresence>
        {me && mobileMenu && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}  onClick={() => setMobileMenu(false)}>
            <motion.div
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div />
              <div>
                <p>@{me.nickname}</p>
                <p>{formatMoney(me.money)}</p>
              </div>
              <div>
                {[
                  ['walk', '🚶', 'Piyoda'],
                  ['cars', '🚗', 'Avtosalon'],
                  ['home', '🏠', myFirstPlot ? 'Uyim' : 'Markaz'],
                  ['tour', '🏛️', "Yangi O'zbekiston"],
                  ['market', '🏷️', listingCount > 0 ? `Bozor (${listingCount})` : 'Bozor'],
                  ['people', '👥', 'Aholi'],
                  ['full', '⛶', fullscreen ? 'Kichraytirish' : "To'liq ekran"],
                ].map(([key, icon, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => runMenu(key)}
                  >
                    <span>{icon}</span>
                    {label}
                  </button>
                ))}
              </div>
              <div>
                <p>Grafika</p>
                <div>
                  {QUALITIES.map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => changeQuality(q.id)}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
              <p>Bir barmoq — xaritani surish • Ikki barmoq — yaqinlashtirish va burish</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* right side: residents + selected plot */}
      {me && !walking && (
        <div>
          {showResidents && <Residents town={town} onPick={focus} />}
          <AnimatePresence mode="wait">
            {selectedId && <PlotPanel key={selectedId} town={town} plotId={selectedId} onClose={() => setSelectedId(null)} onQuiz={(kind, plotId) => (kind === 'library' ? setLibraryOpen(true) : startQuiz(kind, plotId))} onPlan={() => setPlanFor(selectedId)} />}
          </AnimatePresence>
        </div>
      )}

      {/* help */}
      {me && !selectedId && !walking && (
        <Glass>
          <p>
            <MousePointerClick /> Qanday o'ynaladi
          </p>
          <p>
            <b>📚 Kutubxona</b>da savol yechib pul ishlang → qizil <b>SOTILADI</b> taxtali hovlini oling → har qavat uchun <b>imtihon</b> topshirib uy quring.
          </p>
          <p>Bo'sh hovlilar: {freePlots} ta</p>
        </Glass>
      )}

      {town && !me && (
        <div>
          <JoinCard />
        </div>
      )}

      <AnimatePresence>{carShop && me && <CarShop town={town} onClose={() => setCarShop(false)} />}</AnimatePresence>
      <AnimatePresence>
        {me && planFor && town.plots.some((p) => p.plotId === planFor) && (
          <BuildPlanner plotId={planFor} owned={town.plots.find((p) => p.plotId === planFor)} onClose={() => setPlanFor(null)} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {me && marketOpen && (
          <MarketPanel
            town={town}
            onClose={() => setMarketOpen(false)}
            onShowPlot={(id) => {
              setMarketOpen(false)
              focus(id)
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {me && libraryOpen && (
          <LibraryPanel
            onClose={() => setLibraryOpen(false)}
            onStart={(topicKey) => {
              setLibraryOpen(false)
              startQuiz('library', undefined, topicKey)
            }}
          />
        )}
      </AnimatePresence>
      {me && <QuizModal onBuilt={(plotId) => focus(plotId)} />}
    </div>
  )
}

export default TownPage
