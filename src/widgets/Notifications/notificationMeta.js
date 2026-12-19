import { AlertTriangle, Ban, BookOpenCheck, Bot, Building2, CheckCircle2, Handshake, KeyRound, ListChecks, MessageSquareText, PackageCheck, ShieldAlert, ShieldCheck, ShieldX, ShoppingBag, Timer, XCircle } from 'lucide-react'

/** Icon + tone per notification type. */
export const NOTIFICATION_META = {
  order_new: { icon: ShoppingBag, tone: 'bg-warn-soft text-warn' },
  order_cancelled: { icon: Ban, tone: 'bg-raised text-muted' },
  order_ordered: { icon: CheckCircle2, tone: 'bg-accent-soft text-accent' },
  order_delivered: { icon: PackageCheck, tone: 'bg-ok-soft text-ok' },
  order_rejected: { icon: XCircle, tone: 'bg-danger-soft text-danger' },
  order_note: { icon: MessageSquareText, tone: 'bg-accent-soft text-accent' },
  pin_reset: { icon: KeyRound, tone: 'bg-accent-soft text-accent' },
  lesson_quiz: { icon: ListChecks, tone: 'bg-ok-soft text-ok' },
  town_warning: { icon: ShieldAlert, tone: 'bg-danger-soft text-danger' },
  town_restored: { icon: Building2, tone: 'bg-ok-soft text-ok' },
  town_deal_started: { icon: Timer, tone: 'bg-warn-soft text-warn' },
  town_deal_done: { icon: Handshake, tone: 'bg-ok-soft text-ok' },
  town_deal_cancelled: { icon: Ban, tone: 'bg-raised text-muted' },
  insurance_claim: { icon: ShieldAlert, tone: 'bg-warn-soft text-warn' },
  insurance_paid: { icon: ShieldCheck, tone: 'bg-ok-soft text-ok' },
  insurance_rejected: { icon: ShieldX, tone: 'bg-danger-soft text-danger' },
  homework_new: { icon: BookOpenCheck, tone: 'bg-accent-soft text-accent' },
  homework_checked: { icon: Bot, tone: 'bg-ok-soft text-ok' },
  homework_warning: { icon: AlertTriangle, tone: 'bg-warn-soft text-warn' },
}

export function getNotificationMeta(type) {
  return NOTIFICATION_META[type] ?? NOTIFICATION_META.order_ordered
}

/** Soft two-note chime via Web Audio — silent if the browser blocks audio. */
export function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    ;[880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = ctx.currentTime + i * 0.12
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35)
      osc.connect(gain).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.4)
    })
    setTimeout(() => ctx.close(), 1000)
  } catch {
    /* audio unavailable */
  }
}
