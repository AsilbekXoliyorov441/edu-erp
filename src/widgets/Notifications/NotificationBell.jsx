import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bell, CheckCheck } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { useNotifications } from '@/entities/notification/model/store'
import { useAuthStore } from '@/entities/session/model/store'
import { formatRelativeUz } from '@/shared/lib/date'
import { ROUTES } from '@/shared/config/constants'
import { getNotificationMeta, playChime } from '@/widgets/Notifications/notificationMeta'

const BASE_TITLE = typeof document !== 'undefined' ? document.title : ''

function NotificationRow({ item, onOpen }) {
  const { icon: Icon } = getNotificationMeta(item.type)
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
    >
      <Icon  strokeWidth={1.75} aria-hidden="true" />
      <span>
        <span>
          <span>
            {item.title}
          </span>
          {!item.read && <span  aria-label="O'qilmagan" />}
        </span>
        <span>{item.body}</span>
        <span>{formatRelativeUz(item.createdAt)}</span>
      </span>
    </button>
  )
}

/** Header bell: unread counter, latest notifications, and a live toast + chime when a new
 * one arrives while the app is open. Also mirrors the unread count in the tab title. */
export function NotificationBell() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const { items, unreadCount, loaded, markRead, markAllRead } = useNotifications()
  const seenIds = useRef(null)
  const isSuperAdmin = useAuthStore((s) => s.isSuperAdmin)

  /** Where a notification leads, or null. Admins land on the claims page for a new claim;
   * everyone else on the town for deals and insurance. */
  const targetOf = (item) => {
    if (item.orderId) return ROUTES.ORDERS
    if (item.type === 'lesson_quiz') return ROUTES.LESSON_QUIZ
    if (item.type.startsWith('homework_')) return ROUTES.HOMEWORK
    if (item.type === 'insurance_claim' && isSuperAdmin) return ROUTES.INSURANCE
    if (item.type.startsWith('town_') || item.type.startsWith('insurance_')) return ROUTES.GAMES
    return null
  }

  const openItem = (item) => {
    if (!item.read) markRead(item.id).catch(() => {})
    setOpen(false)
    const to = targetOf(item)
    if (to) navigate(to)
  }

  // Toast only notifications that appear after the first load.
  useEffect(() => {
    if (!loaded) return
    if (seenIds.current === null) {
      seenIds.current = new Set(items.map((i) => i.id))
      return
    }
    const fresh = items.filter((i) => !seenIds.current.has(i.id))
    fresh.forEach((i) => seenIds.current.add(i.id))
    if (fresh.length === 0) return
    playChime()
    fresh
      .slice(0, 3)
      .reverse()
      .forEach((item) => {
        const { icon: Icon } = getNotificationMeta(item.type)
        toast(item.title, {
          description: item.body,
          icon: <Icon  aria-hidden="true" />,
          duration: 7000,
          action: targetOf(item)
            ? { label: item.type === 'lesson_quiz' ? 'Boshlash' : "Ko'rish", onClick: () => openItem(item) }
            : undefined,
        })
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, loaded])

  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) ${BASE_TITLE}` : BASE_TITLE
    return () => {
      document.title = BASE_TITLE
    }
  }, [unreadCount])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={unreadCount > 0 ? `Bildirishnomalar, ${unreadCount} ta o'qilmagan` : 'Bildirishnomalar'}
        >
          <Bell size={16} strokeWidth={1.75} aria-hidden="true" />
          {unreadCount > 0 && (
            <span>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end">
        <div>
          <div>
            <p>Bildirishnomalar</p>
            <p>
              {unreadCount > 0 ? `${unreadCount} ta o'qilmagan` : "Hammasi o'qilgan"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllRead().catch(() => {})}
            >
              <CheckCheck /> Hammasini o'qish
            </button>
          )}
        </div>
        <div>
          {items.length === 0 ? (
            <div>
              <p>Bildirishnoma yo'q</p>
              <p>Buyurtmalar bo'yicha yangiliklar shu yerda chiqadi.</p>
            </div>
          ) : (
            items.map((item) => <NotificationRow key={item.id} item={item} onOpen={openItem} />)
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
