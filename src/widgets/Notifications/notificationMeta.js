import { AlertTriangle, Ban, BookOpenCheck, Bot, Building2, CheckCircle2, Handshake, KeyRound, ListChecks, MessageSquareText, PackageCheck, ShieldAlert, ShieldCheck, ShieldX, ShoppingBag, Timer, XCircle } from 'lucide-react'

/** Icon + tone per notification type. */
export const NOTIFICATION_META = {
  order_new: { icon: ShoppingBag },
  order_cancelled: { icon: Ban },
  order_ordered: { icon: CheckCircle2 },
  order_delivered: { icon: PackageCheck },
  order_rejected: { icon: XCircle },
  order_note: { icon: MessageSquareText },
  pin_reset: { icon: KeyRound },
  lesson_quiz: { icon: ListChecks },
  town_warning: { icon: ShieldAlert },
  town_restored: { icon: Building2 },
  town_deal_started: { icon: Timer },
  town_deal_done: { icon: Handshake },
  town_deal_cancelled: { icon: Ban },
  insurance_claim: { icon: ShieldAlert },
  insurance_paid: { icon: ShieldCheck },
  insurance_rejected: { icon: ShieldX },
  homework_new: { icon: BookOpenCheck },
  homework_checked: { icon: Bot },
  homework_warning: { icon: AlertTriangle },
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
