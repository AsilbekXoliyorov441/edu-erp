import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, ShieldAlert } from 'lucide-react'
import { useMyTownDeals, useTownActions } from '@/entities/town/model/store'
import { DEAL, dealStep, formatMoney } from '@/shared/config/town'
import { Badge } from '@/shared/ui/badge'
import { cn } from '@/shared/lib/utils'

function useNow(ms) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

function clock(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`
}

function DealRow({ deal, now, compact }) {
  const actions = useTownActions()
  const [busy, setBusy] = useState(false)
  const { index, frac } = dealStep(deal.createdAt, deal.closesAt, now)
  const step = DEAL.STEPS[index]
  const selling = deal.role === 'seller'

  const cancel = async () => {
    setBusy(true)
    try {
      await actions.cancelDeal(deal.id)
      toast.success("Bitim bekor qilindi — mulkingiz o'zingizda qoldi")
    } catch (err) {
      toast.error(err?.data ?? "Bekor qilib bo'lmadi")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-line bg-surface px-4 py-3 text-fg',
      )}
      role="status"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Badge variant={selling ? 'warning' : 'default'}>{selling ? 'Sotuv' : 'Xarid'}</Badge>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {selling
              ? `${deal.label} sotilmoqda — @${deal.other}, ${formatMoney(deal.price)}`
              : `${deal.label} — @${deal.other}dan sotib olyapsiz, ${formatMoney(deal.price)}`}
          </p>
          {!compact && <p className="text-xs text-muted">{step.title}: {step.desc}</p>}
        </div>
        <span className="num rounded-md bg-control px-2 py-0.5 text-sm font-medium">
          {clock(deal.closesAt - now)} qoldi
        </span>
        {selling && (
          <button
            type="button"
            onClick={cancel}
            disabled={busy}
            className="flex h-7 cursor-pointer items-center gap-1.5 rounded-lg bg-danger-soft px-2.5 text-xs font-medium text-danger transition-colors hover:bg-danger hover:text-on-accent disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldAlert className="size-3.5" />}
            Bu men emasman — bekor qilish
          </button>
        )}
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-control">
        <div className={cn('h-full rounded-full transition-[width] duration-1000', selling ? 'bg-warn' : 'bg-accent')} style={{ width: `${Math.round(frac * 100)}%` }} />
      </div>
      {!compact && !selling && (
        <p className="mt-1.5 text-xs text-faint">Pulingiz bitim tugaguncha bankda saqlanadi. Egasi bekor qilsa, to'liq qaytariladi.</p>
      )}
    </div>
  )
}

/** "Your house is being sold — 52:14 left" on every page while a town deal is open, with
 * the seller's "this wasn't me" cancel button. */
export function TownDealBanner({ compact = false, className }) {
  const deals = useMyTownDeals()
  const now = useNow(1000)
  const open = deals.filter((d) => d.closesAt > now - 60_000)
  if (open.length === 0) return null
  return (
    <div className={cn('space-y-2', className)}>
      {open.map((d) => (
        <DealRow key={d.id} deal={d} now={now} compact={compact} />
      ))}
    </div>
  )
}
