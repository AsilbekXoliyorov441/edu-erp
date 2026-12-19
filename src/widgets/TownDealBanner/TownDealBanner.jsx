import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, ShieldAlert } from 'lucide-react'
import { useMyTownDeals, useTownActions } from '@/entities/town/model/store'
import { DEAL, dealStep, formatMoney } from '@/shared/config/town'
import { Badge } from '@/shared/ui/badge'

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
      role="status"
    >
      <div>
        <Badge variant={selling ? 'warning' : 'default'}>{selling ? 'Sotuv' : 'Xarid'}</Badge>
        <div>
          <p>
            {selling
              ? `${deal.label} sotilmoqda — @${deal.other}, ${formatMoney(deal.price)}`
              : `${deal.label} — @${deal.other}dan sotib olyapsiz, ${formatMoney(deal.price)}`}
          </p>
          {!compact && <p>{step.title}: {step.desc}</p>}
        </div>
        <span>
          {clock(deal.closesAt - now)} qoldi
        </span>
        {selling && (
          <button
            type="button"
            onClick={cancel}
            disabled={busy}
          >
            {busy ? <Loader2 /> : <ShieldAlert />}
            Bu men emasman — bekor qilish
          </button>
        )}
      </div>
      <div>
        <div  style={{ width: `${Math.round(frac * 100)}%` }} />
      </div>
      {!compact && !selling && (
        <p>Pulingiz bitim tugaguncha bankda saqlanadi. Egasi bekor qilsa, to'liq qaytariladi.</p>
      )}
    </div>
  )
}

/** "Your house is being sold — 52:14 left" on every page while a town deal is open, with
 * the seller's "this wasn't me" cancel button. */
export function TownDealBanner({ compact = false }) {
  const deals = useMyTownDeals()
  const now = useNow(1000)
  const open = deals.filter((d) => d.closesAt > now - 60_000)
  if (open.length === 0) return null
  return (
    <div>
      {open.map((d) => (
        <DealRow key={d.id} deal={d} now={now} compact={compact} />
      ))}
    </div>
  )
}
