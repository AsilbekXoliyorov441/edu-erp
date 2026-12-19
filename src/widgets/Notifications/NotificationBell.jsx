import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bell, CheckCheck } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { useNotifications } from '@/entities/notification/model/store'
import { useAuthStore } from '@/entities/session/model/store'
import { formatRelativeUz } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { ROUTES } from '@/shared/config/constants'
import { getNotificationMeta, playChime } from '@/widgets/Notifications/notificationMeta'

const BASE_TITLE = typeof document !== 'undefined' ? document.title : ''

function NotificationRow({ item, onOpen }) {
  const { icon: Icon } = getNotificationMeta(item.type)
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={cn(
        'flex w-full cursor-pointer items-start gap-3 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-raised',
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0 text-faint" strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn('truncate text-sm text-fg', !item.read ? 'font-semibold' : 'font-medium')}>
            {item.title}
          </span>
          {!item.read && <span className="size-2 shrink-0 rounded-full bg-accent" aria-label="O'qilmagan" />}
        </span>
        <span className="line-clamp-2 text-xs text-muted">{item.body}</span>
        <span className="mt-0.5 block text-xs text-faint">{formatRelativeUz(item.createdAt)}</span>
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
          icon: <Icon className="size-4 text-faint" aria-hidden="true" />,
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
          className="relative flex size-7 cursor-pointer items-center justify-center rounded-md text-faint transition-colors hover:bg-raised hover:text-fg"
        >
          <Bell size={16} strokeWidth={1.75} aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="num absolute -top-1 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-2xs font-semibold text-on-accent">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(380px,calc(100vw-24px))] p-0">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-fg">Bildirishnomalar</p>
            <p className="text-xs text-muted">
              {unreadCount > 0 ? `${unreadCount} ta o'qilmagan` : "Hammasi o'qilgan"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllRead().catch(() => {})}
              className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted hover:bg-raised hover:text-fg"
            >
              <CheckCheck className="size-3.5" /> Hammasini o'qish
            </button>
          )}
        </div>
        <div className="max-h-[420px] overflow-y-auto p-1">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <p className="text-sm font-medium text-fg">Bildirishnoma yo'q</p>
              <p className="text-xs text-muted">Buyurtmalar bo'yicha yangiliklar shu yerda chiqadi.</p>
            </div>
          ) : (
            items.map((item) => <NotificationRow key={item.id} item={item} onOpen={openItem} />)
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
