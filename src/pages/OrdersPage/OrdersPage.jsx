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
    <p>
      <MessageSquareText  aria-hidden="true" />
      <span>{order.comment}</span>
    </p>
  )
}

/** The teacher's reply on the order, as the student sees it. */
function TeacherNote({ order }) {
  if (!order.teacherNote) return null
  return (
    <p>
      <MessageSquareText  aria-hidden="true" />
      <span>
        <b>Ustoz: </b>
        <span>{order.teacherNote}</span>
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
      <div>
        <TeacherNote order={order} />
        <button
          type="button"
          onClick={() => {
            setText(order.teacherNote ?? '')
            setEditing(true)
          }}
        >
          <MessageSquareText  aria-hidden="true" /> {order.teacherNote ? 'Izohni tahrirlash' : "O'quvchiga izoh yozish"}
        </button>
      </div>
    )
  }
  return (
    <div>
      <Textarea
        value={text}
        maxLength={300}
        rows={2}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        placeholder="Masalan: sovg'a keyingi hafta keladi, juma kuni olib ketasan"
      />
      <div>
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
      <p>
        {order.status === ORDER_STATUS.DELIVERED ? 'Topshirdi' : 'Buyurtma berdi'}:{' '}
        <span>{order.handledByName ?? '—'}</span> · {formatUzDate(at, { withTime: true })}
      </p>
    )
  }
  if (order.status === ORDER_STATUS.REJECTED) {
    return (
      <p>
        Rad etildi{order.handledByName ? ` (${order.handledByName})` : ''}
        {order.rejectReason ? `: ${order.rejectReason}` : ''}
      </p>
    )
  }
  return null
}

const fmtSom = (n) => `${Math.round(n).toLocaleString('ru-RU')} so'm`

/** The so'm price, blurred until clicked (so it isn't read out over a student's shoulder). */
function SomSpoiler({ coins }) {
  const [shown, setShown] = useState(false)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        setShown((v) => !v)
      }}
      title={shown ? 'Yashirish' : "So'mdagi narxini ko'rish"}
    >
      {!shown && <Eye  aria-hidden="true" />}
      <span  aria-hidden={!shown}>
        {fmtSom(coins * COIN_TO_SOM_RATE)}
      </span>
      {!shown && <span>So'mdagi narxini ko'rish</span>}
    </button>
  )
}

/** Gift picture: click → big in a modal, with the coin price and the so'm price spoiler. */
function GiftPreview({ order }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button"  aria-label={`${order.giftName}: kattalashtirish`}>
          <GiftThumb image={order.giftImage} icon={order.giftIcon} name={order.giftName} />
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{order.giftName}</DialogTitle>
          <DialogDescription>
            {order.studentName} · {order.groupName}
          </DialogDescription>
        </DialogHeader>
        <div>
          {order.giftImage ? (
            <img src={order.giftImage} alt={order.giftName} />
          ) : (
            <div>
              <GiftIcon icon={order.giftIcon} />
            </div>
          )}
        </div>
        <div>
          <Badge variant="coin">{order.giftPrice} coin</Badge>
          <SomSpoiler coins={order.giftPrice} />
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
      <Card>
        <CardContent>
          <div>
            <GiftPreview order={order} />
            <div>
              <div>
                <p>{order.giftName}</p>
                <Badge variant="coin">{order.giftPrice} coin</Badge>
                <SomSpoiler coins={order.giftPrice} />
              </div>
              <div>
                <Link to={ROUTES.studentProfile(order.studentId)}>
                  {order.studentName}
                </Link>
                <span>
                  <GroupIcon direction={order.groupDirection} />
                  {order.groupName}
                </span>
                <span  title={formatUzDate(order.createdAt, { withTime: true })}>
                  {formatRelativeUz(order.createdAt)}
                </span>
              </div>
              {isPending && order.studentBalance != null && (
                <p>
                  {short ? <AlertTriangle /> : <Coins />}
                  Balansi: <b>{order.studentBalance} coin</b>
                  {short && " — yetarli emas, rad eting"}
                </p>
              )}
              <OrderComment order={order} />
              <TeacherNoteEditor order={order} />
              <OrderMeta order={order} />
              {(order.status === ORDER_STATUS.ORDERED || order.status === ORDER_STATUS.DELIVERED) && (
                <OrderProgress status={order.status} />
              )}
            </div>
          </div>
          <div>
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
    <div>
      <div>
        <StatTile icon={Clock3} label="Yangi so'rovlar" value={pendingCount} />
        <StatTile
          icon={CheckCircle2}
          label="Topshirilishi kerak"
          value={orders.filter((o) => o.status === ORDER_STATUS.ORDERED).length}
        />
        <StatTile
          icon={PackageCheck}
          label="Topshirilgan"
          value={orders.filter((o) => o.status === ORDER_STATUS.DELIVERED).length}
        />
        <StatTile icon={Coins} label="Sovg'alarga sarflangan" value={`${spent} coin`} />
      </div>

      <div>
        <div  role="tablist">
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
              >
                {f.label}
                <span
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
        <div>
          <div>
            <Search />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="O'quvchi yoki sovg'a" />
          </div>
          {groups.length > 1 && (
            <Select value={groupId} onValueChange={setGroupId}>
              <SelectTrigger>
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
        <div>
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
    <div>
      <div>
        <StatTile icon={Coins} label="Balans" value={`${balance} coin`} />
        <StatTile icon={Clock3} label="Band qilingan" value={`${reserved} coin`} />
        <StatTile icon={ShoppingBag} label="Ishlatish mumkin" value={`${balance - reserved} coin`} />
      </div>

      <PinSettingsCard />

      {orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Hali buyurtma bermagansiz"
          description="Coin Market'dan yoqqan sovg'ani tanlang va coinlaringizga buyurtma qiling."
          action={
            <Button asChild >
              <Link to={ROUTES.COIN_MARKET}>
                <Store /> Coin Market
              </Link>
            </Button>
          }
        />
      ) : (
        <div>
          {orders.map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.03, 0.3) }}
            >
              <Card>
                <CardContent>
                  <div>
                    <GiftThumb image={order.giftImage} icon={order.giftIcon} name={order.giftName} />
                    <div>
                      <p>{order.giftName}</p>
                      <div>
                        <Badge variant="coin">{order.giftPrice} coin</Badge>
                        <span>{formatUzDate(order.createdAt, { withTime: true })}</span>
                      </div>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <OrderProgress status={order.status} />
                  <OrderComment order={order} />
                  <TeacherNote order={order} />
                  {order.status === ORDER_STATUS.PENDING && (
                    <div>
                      <p>
                        Ustoz tasdiqlashini kutmoqda. {order.giftPrice} coin band qilingan, hali yechilmagan.
                      </p>
                      <CancelOrderButton order={order} />
                    </div>
                  )}
                  {order.status === ORDER_STATUS.ORDERED && (
                    <p>
                      Ustozingiz buyurtma berdi — balansingizdan {order.giftPrice} coin yechildi. Sovg'a tez orada qo'lingizga
                      beriladi.
                    </p>
                  )}
                  {order.status === ORDER_STATUS.REJECTED && (
                    <p>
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
      <div>
        <Skeleton />
        <Skeleton />
        <Skeleton />
      </div>
    )
  }

  return role === ROLES.STUDENT ? <StudentOrders orders={items} /> : <TeacherOrders orders={items} />
}
