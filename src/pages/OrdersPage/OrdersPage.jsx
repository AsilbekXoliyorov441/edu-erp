import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Clock3, Coins, Eye, Inbox, MessageSquareText, PackageCheck, Search, ShoppingBag, Store } from 'lucide-react'
import { Stat } from '@/shared/ui/page'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { GiftIcon } from '@/entities/gift/ui/GiftIcon'
import { Card, CardContent } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Badge } from '@/shared/ui/badge'
import { EmptyState } from '@/shared/ui/empty-state'
import { Skeleton } from '@/shared/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { useAuthStore } from '@/entities/session/model/store'
import { useGiftOrderActions, useGiftOrders } from '@/entities/gift-order/model/store'
import { Textarea } from '@/shared/ui/textarea'
import { toast } from 'sonner'
import { ORDER_STATUS, getReservedCoins } from '@/entities/gift-order/model/status'
import { OrderStatusBadge } from '@/entities/gift-order/ui/OrderStatusBadge'
import { OrderProgress } from '@/entities/gift-order/ui/OrderProgress'
import { GiftThumb } from '@/entities/gift-order/ui/GiftThumb'
import { GroupIcon } from '@/entities/group/ui/GroupIcon'
import { useTransactionStore } from '@/entities/transaction/model/store'
import { OrderActions } from '@/features/manage-orders/ui/OrderActions'
import { CancelOrderButton } from '@/features/order-gift/ui/CancelOrderButton'
import { PinSettingsCard } from '@/features/order-gift/ui/PinSettingsCard'
import { getStudentBalance } from '@/shared/lib/stats'
import { formatRelativeUz, formatUzDate } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { COIN_TO_SOM_RATE, ROLES, ROUTES } from '@/shared/config/constants'

const FILTERS = [
  { key: 'pending', label: 'Yangi', match: (o) => o.status === ORDER_STATUS.PENDING },
  { key: 'ordered', label: 'Topshirilishi kerak', match: (o) => o.status === ORDER_STATUS.ORDERED },
  { key: 'delivered', label: 'Topshirilgan', match: (o) => o.status === ORDER_STATUS.DELIVERED },
  {
    key: 'closed',
    label: 'Rad / bekor',
    match: (o) => o.status === ORDER_STATUS.REJECTED || o.status === ORDER_STATUS.CANCELLED,
  },
  { key: 'all', label: 'Hammasi', match: () => true },
]

function StatTile({ label, value }) {
  return <Stat label={label} value={value} />
}

/** The student's own note, quoted under the order. */
function OrderComment({ order }) {
  if (!order.comment) return null
  return (
    <p className="flex items-start gap-1.5 rounded-lg bg-raised px-2.5 py-1.5 text-xs text-fg">
      <MessageSquareText className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden="true" />
      <span className="whitespace-pre-wrap">{order.comment}</span>
    </p>
  )
}

/** The teacher's reply on the order, as the student sees it. */
function TeacherNote({ order }) {
  if (!order.teacherNote) return null
  return (
    <p className="flex items-start gap-1.5 rounded-lg bg-accent-soft px-2.5 py-1.5 text-xs text-fg">
      <MessageSquareText className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
      <span>
        <b className="text-accent">Ustoz: </b>
        <span className="whitespace-pre-wrap">{order.teacherNote}</span>
      </span>
    </p>
  )
}

/** Teacher: write, edit or clear their note on the order (the student gets a notification). */
function TeacherNoteEditor({ order }) {
  const { setTeacherNote } = useGiftOrderActions()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(order.teacherNote ?? '')
  const [busy, setBusy] = useState(false)

  const save = async (value) => {
    setBusy(true)
    try {
      await setTeacherNote(order.id, value)
      toast.success(value.trim() ? "Izoh yuborildi — o'quvchiga xabar boradi" : "Izoh o'chirildi")
      setEditing(false)
    } catch (err) {
      toast.error(err?.data ?? "Yuborib bo'lmadi")
    } finally {
      setBusy(false)
    }
  }

  if (!editing) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <TeacherNote order={order} />
        <button
          type="button"
          onClick={() => {
            setText(order.teacherNote ?? '')
            setEditing(true)
          }}
          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-accent hover:underline"
        >
          <MessageSquareText className="size-3.5" aria-hidden="true" /> {order.teacherNote ? 'Izohni tahrirlash' : "O'quvchiga izoh yozish"}
        </button>
      </div>
    )
  }
  return (
    <div className="max-w-md space-y-1.5">
      <Textarea
        value={text}
        maxLength={300}
        rows={2}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        placeholder="Masalan: sovg'a keyingi hafta keladi, juma kuni olib ketasan"
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => save(text)} disabled={busy || !text.trim()}>
          Yuborish
        </Button>
        {order.teacherNote && (
          <Button size="sm" variant="ghost" onClick={() => save('')} disabled={busy}>
            O'chirish
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)} disabled={busy}>
          Bekor
        </Button>
      </div>
    </div>
  )
}

function OrderMeta({ order }) {
  if (order.status === ORDER_STATUS.ORDERED || order.status === ORDER_STATUS.DELIVERED) {
    const at = order.status === ORDER_STATUS.DELIVERED ? order.deliveredAt : order.orderedAt
    return (
      <p className="text-xs text-muted">
        {order.status === ORDER_STATUS.DELIVERED ? 'Topshirdi' : 'Buyurtma berdi'}:{' '}
        <span className="text-fg">{order.handledByName ?? '—'}</span> · {formatUzDate(at, { withTime: true })}
      </p>
    )
  }
  if (order.status === ORDER_STATUS.REJECTED) {
    return (
      <p className="text-xs text-danger">
        Rad etildi{order.handledByName ? ` (${order.handledByName})` : ''}
        {order.rejectReason ? `: ${order.rejectReason}` : ''}
      </p>
    )
  }
  return null
}

const fmtSom = (n) => `${Math.round(n).toLocaleString('ru-RU')} so'm`

/** The so'm price, blurred until clicked (so it isn't read out over a student's shoulder). */
function SomSpoiler({ coins, className }) {
  const [shown, setShown] = useState(false)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        setShown((v) => !v)
      }}
      title={shown ? 'Yashirish' : "So'mdagi narxini ko'rish"}
      className={cn('inline-flex cursor-pointer items-center gap-1 rounded-full bg-raised px-2 py-0.5 text-xs font-semibold text-fg', className)}
    >
      {!shown && <Eye className="size-3.5 text-muted" aria-hidden="true" />}
      <span className={cn('num transition-[filter]', !shown && 'blur-[5px] select-none')} aria-hidden={!shown}>
        {fmtSom(coins * COIN_TO_SOM_RATE)}
      </span>
      {!shown && <span className="sr-only">So'mdagi narxini ko'rish</span>}
    </button>
  )
}

/** Gift picture: click → big in a modal, with the coin price and the so'm price spoiler. */
function GiftPreview({ order }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="shrink-0 cursor-zoom-in rounded-xl transition-opacity hover:opacity-85" aria-label={`${order.giftName}: kattalashtirish`}>
          <GiftThumb image={order.giftImage} icon={order.giftIcon} name={order.giftName} />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{order.giftName}</DialogTitle>
          <DialogDescription>
            {order.studentName} · {order.groupName}
          </DialogDescription>
        </DialogHeader>
        <div className="flex max-h-[60vh] items-center justify-center overflow-hidden rounded-xl border border-line bg-raised">
          {order.giftImage ? (
            <img src={order.giftImage} alt={order.giftName} className="max-h-[60vh] w-full object-contain" />
          ) : (
            <div className="flex size-48 items-center justify-center text-coin">
              <GiftIcon icon={order.giftIcon} className="size-24" />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="coin">{order.giftPrice} coin</Badge>
          <SomSpoiler coins={order.giftPrice} className="text-sm" />
        </div>
        {order.comment && <OrderComment order={order} />}
      </DialogContent>
    </Dialog>
  )
}

function TeacherOrderCard({ order, index }) {
  const isPending = order.status === ORDER_STATUS.PENDING
  const short = isPending && order.studentBalance != null && order.studentBalance < order.giftPrice
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.03, 0.3) }}>
      <Card className={cn('overflow-hidden', isPending && 'border-l-4 border-l-warning')}>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <GiftPreview order={order} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="line-clamp-1 font-semibold text-fg">{order.giftName}</p>
                <Badge variant="coin">{order.giftPrice} coin</Badge>
                <SomSpoiler coins={order.giftPrice} />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <Link to={ROUTES.studentProfile(order.studentId)} className="font-medium text-accent hover:underline">
                  {order.studentName}
                </Link>
                <span className="flex items-center gap-1.5 text-muted">
                  <GroupIcon direction={order.groupDirection} className="size-5 rounded-md" iconClassName="size-3" />
                  {order.groupName}
                </span>
                <span className="text-xs text-muted" title={formatUzDate(order.createdAt, { withTime: true })}>
                  {formatRelativeUz(order.createdAt)}
                </span>
              </div>
              {isPending && order.studentBalance != null && (
                <p className={cn('flex items-center gap-1 text-xs', short ? 'text-danger' : 'text-muted')}>
                  {short ? <AlertTriangle className="size-3.5" /> : <Coins className="size-3.5" />}
                  Balansi: <b className="num">{order.studentBalance} coin</b>
                  {short && " — yetarli emas, rad eting"}
                </p>
              )}
              <OrderComment order={order} />
              <TeacherNoteEditor order={order} />
              <OrderMeta order={order} />
              {(order.status === ORDER_STATUS.ORDERED || order.status === ORDER_STATUS.DELIVERED) && (
                <OrderProgress status={order.status} className="max-w-md pt-1" />
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <OrderStatusBadge status={order.status} />
            <OrderActions order={order} />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function TeacherOrders({ orders }) {
  const pendingCount = orders.filter((o) => o.status === ORDER_STATUS.PENDING).length
  const [filter, setFilter] = useState(() => (pendingCount > 0 ? 'pending' : 'all'))
  const [groupId, setGroupId] = useState('all')
  const [search, setSearch] = useState('')

  const groups = useMemo(() => {
    const map = new Map()
    orders.forEach((o) => map.set(o.groupId, o.groupName))
    return [...map].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  }, [orders])

  const scoped = orders.filter(
    (o) =>
      (groupId === 'all' || o.groupId === groupId) &&
      (!search.trim() ||
        o.studentName.toLowerCase().includes(search.trim().toLowerCase()) ||
        o.giftName.toLowerCase().includes(search.trim().toLowerCase())),
  )
  const active = FILTERS.find((f) => f.key === filter)
  const visible = scoped.filter(active.match)
  const spent = orders
    .filter((o) => o.status === ORDER_STATUS.ORDERED || o.status === ORDER_STATUS.DELIVERED)
    .reduce((sum, o) => sum + o.giftPrice, 0)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={Clock3} label="Yangi so'rovlar" value={pendingCount} tone="bg-warn-soft text-warn" />
        <StatTile
          icon={CheckCircle2}
          label="Topshirilishi kerak"
          value={orders.filter((o) => o.status === ORDER_STATUS.ORDERED).length}
          tone="bg-accent-soft text-accent"
        />
        <StatTile
          icon={PackageCheck}
          label="Topshirilgan"
          value={orders.filter((o) => o.status === ORDER_STATUS.DELIVERED).length}
          tone="bg-ok-soft text-ok"
        />
        <StatTile icon={Coins} label="Sovg'alarga sarflangan" value={`${spent} coin`} tone="bg-coin-soft text-coin" />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-raised p-1" role="tablist">
          {FILTERS.map((f) => {
            const count = scoped.filter(f.match).length
            const selected = f.key === filter
            return (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(f.key)}
                className={cn(
                  'flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                  selected ? 'bg-surface text-fg ' : 'text-muted hover:text-fg',
                )}
              >
                {f.label}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-xs num',
                    f.key === 'pending' && count > 0 ? 'bg-warn text-on-accent' : 'bg-raised text-muted',
                  )}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="O'quvchi yoki sovg'a" className="pl-9" />
          </div>
          {groups.length > 1 && (
            <Select value={groupId} onValueChange={setGroupId}>
              <SelectTrigger className="sm:w-48">
                <SelectValue placeholder="Guruh" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Barcha guruhlar</SelectItem>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={filter === 'pending' ? "Yangi so'rov yo'q" : "Buyurtma yo'q"}
          description={
            orders.length === 0
              ? "O'quvchilar Coin Market'dan sovg'a buyurtma qilganda shu yerda ko'rinadi."
              : "Bu bo'limda hozircha hech narsa yo'q."
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((order, index) => (
            <TeacherOrderCard key={order.id} order={order} index={index} />
          ))}
        </div>
      )}
    </div>
  )
}

function StudentOrders({ orders }) {
  const userId = useAuthStore((s) => s.userId)
  const transactions = useTransactionStore((s) => s.items)
  const balance = getStudentBalance(userId, transactions)
  const reserved = getReservedCoins(orders, userId)

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile icon={Coins} label="Balans" value={`${balance} coin`} tone="bg-coin-soft text-coin" />
        <StatTile icon={Clock3} label="Band qilingan" value={`${reserved} coin`} tone="bg-warn-soft text-warn" />
        <StatTile icon={ShoppingBag} label="Ishlatish mumkin" value={`${balance - reserved} coin`} tone="bg-ok-soft text-ok" />
      </div>

      <PinSettingsCard />

      {orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Hali buyurtma bermagansiz"
          description="Coin Market'dan yoqqan sovg'ani tanlang va coinlaringizga buyurtma qiling."
          action={
            <Button asChild className="gap-1.5">
              <Link to={ROUTES.COIN_MARKET}>
                <Store className="size-4" /> Coin Market
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.03, 0.3) }}
            >
              <Card>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <GiftThumb image={order.giftImage} icon={order.giftIcon} name={order.giftName} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="line-clamp-2 font-semibold text-fg">{order.giftName}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                        <Badge variant="coin">{order.giftPrice} coin</Badge>
                        <span>{formatUzDate(order.createdAt, { withTime: true })}</span>
                      </div>
                    </div>
                    <OrderStatusBadge status={order.status} className="shrink-0" />
                  </div>
                  <OrderProgress status={order.status} />
                  <OrderComment order={order} />
                  <TeacherNote order={order} />
                  {order.status === ORDER_STATUS.PENDING && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-warn-soft px-3 py-2">
                      <p className="text-xs text-fg">
                        Ustoz tasdiqlashini kutmoqda. {order.giftPrice} coin band qilingan, hali yechilmagan.
                      </p>
                      <CancelOrderButton order={order} />
                    </div>
                  )}
                  {order.status === ORDER_STATUS.ORDERED && (
                    <p className="rounded-xl bg-accent-soft px-3 py-2 text-xs text-fg">
                      Ustozingiz buyurtma berdi — balansingizdan {order.giftPrice} coin yechildi. Sovg'a tez orada qo'lingizga
                      beriladi.
                    </p>
                  )}
                  {order.status === ORDER_STATUS.REJECTED && (
                    <p className="rounded-xl bg-danger-soft px-3 py-2 text-xs text-danger">
                      Rad etildi{order.rejectReason ? `: ${order.rejectReason}` : ''}. Coinlaringiz yechilmadi.
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

export function OrdersPage() {
  const role = useAuthStore((s) => s.role)
  const { items, loading } = useGiftOrders()

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
    )
  }

  return role === ROLES.STUDENT ? <StudentOrders orders={items} /> : <TeacherOrders orders={items} />
}
