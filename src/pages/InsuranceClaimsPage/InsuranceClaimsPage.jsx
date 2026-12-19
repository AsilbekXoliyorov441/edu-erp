import { useState } from 'react'
import { toast } from 'sonner'
import { CheckCircle2, Clock3, Coins, Landmark, ShieldCheck, XCircle } from 'lucide-react'
import { Card, CardContent } from '@/shared/ui/card'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { EmptyState } from '@/shared/ui/empty-state'
import { Skeleton } from '@/shared/ui/skeleton'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { useDecideClaim, useTownClaims } from '@/entities/town/model/store'
import { formatMoney } from '@/shared/config/town'
import { formatUzDate } from '@/shared/lib/date'

const STATUS = {
  pending: { label: "Ko'rib chiqilmoqda", tone: 'warning', icon: Clock3 },
  approved: { label: "To'landi", tone: 'success', icon: CheckCircle2 },
  rejected: { label: 'Rad etildi', tone: 'destructive', icon: XCircle },
}

function Tile({ icon: Icon, label, value, hint }) {
  return (
    <Card>
      <CardContent>
        <div>
          <Icon />
        </div>
        <div>
          <p>{label}</p>
          <p>{value}</p>
          {hint && <p>{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

function DecideDialog({ claim, approve, trigger }) {
  const decide = useDecideClaim()
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      await decide(claim._id, approve, note)
      toast.success(approve ? `${formatMoney(claim.amount)} to'landi` : "Da'vo rad etildi")
      setOpen(false)
    } catch (err) {
      toast.error(err.data ?? 'Xatolik yuz berdi')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (v) setNote('') }}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{approve ? "Sug'urtani to'lash" : "Da'voni rad etish"}</DialogTitle>
          <DialogDescription asChild>
            <div>
              <p>
                <b>@{claim.nickname}</b>
                {claim.ownerName ? ` (${claim.ownerName})` : ''} — {claim.label}
              </p>
              <p>
                Sug'urta qiymati {formatMoney(claim.insuredValue)}, sotilgan narx {formatMoney(claim.salePrice)} (@{claim.buyerName}).
              </p>
              {approve ? (
                <p>
                  O'quvchiga <b>{formatMoney(claim.amount)}</b> o'tkaziladi. Fond yetmasa, farqini shaharcha qoplaydi.
                </p>
              ) : (
                <p>Pul to'lanmaydi, o'quvchiga sababi bilan xabar boradi.</p>
              )}
            </div>
          </DialogDescription>
        </DialogHeader>
        <div>
          <Label htmlFor={`note-${claim._id}`}>Izoh (ixtiyoriy)</Label>
          <Textarea
            id={`note-${claim._id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={300}
            placeholder={approve ? "Masalan: bozor narxidan past sotilgan" : "Masalan: do'stiga ataylab arzon sotilgan"}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>
            Bekor qilish
          </Button>
          <Button variant={approve ? 'default' : 'destructive'} onClick={submit} disabled={busy}>
            {approve ? "Ha, to'lash" : 'Rad etish'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ClaimCard({ claim }) {
  const st = STATUS[claim.status]
  const lossPct = claim.insuredValue ? Math.round((claim.amount / claim.insuredValue) * 100) : 0
  return (
    <Card>
      <CardContent>
        <div>
          <div>
            <p>{claim.label}</p>
            <Badge variant={st.tone}>
              <st.icon /> {st.label}
            </Badge>
          </div>
          <p>
            Egasi <b>@{claim.nickname}</b>
            {claim.ownerName ? ` (${claim.ownerName})` : ''} → xaridor <b>@{claim.buyerName}</b> •{' '}
            {formatUzDate(claim.createdAt, { withTime: true })}
          </p>
          <div>
            <span>Sug'urta qiymati: <b>{formatMoney(claim.insuredValue)}</b></span>
            <span>Sotilgan: <b>{formatMoney(claim.salePrice)}</b></span>
            <span>
              Zarar: <b>{formatMoney(claim.amount)}</b> ({lossPct}%)
            </span>
          </div>
          {lossPct >= 50 && claim.status === 'pending' && (
            <p>
              ⚠️ Juda arzon sotilgan — do'stiga ataylab sotib, sug'urtadan pul olishga urinish bo'lishi mumkin.
            </p>
          )}
          {claim.status !== 'pending' && (
            <p>
              {claim.decidedByName ?? 'Admin'} • {claim.decidedAt ? formatUzDate(claim.decidedAt, { withTime: true }) : ''}
              {claim.note ? ` — ${claim.note}` : ''}
            </p>
          )}
        </div>
        {claim.status === 'pending' && (
          <div>
            <DecideDialog claim={claim} approve trigger={<Button size="sm"><CheckCircle2 /> To'lash</Button>} />
            <DecideDialog
              claim={claim}
              approve={false}
              trigger={<Button size="sm" variant="outline"><XCircle /> Rad etish</Button>}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** Center admins review insurance claims from the town game. */
export function InsuranceClaimsPage() {
  const data = useTownClaims()
  if (data === undefined) {
    return (
      <div>
        <Skeleton />
        <Skeleton />
      </div>
    )
  }
  const { claims, company } = data
  const pending = claims.filter((c) => c.status === 'pending')
  const done = claims.filter((c) => c.status !== 'pending')

  return (
    <div>
      <div>
        <Tile icon={Clock3} label="Kutilayotgan da'volar" value={pending.length} />
        <Tile icon={Landmark} label="Sug'urta fondi" value={formatMoney(company.pool)} />
        <Tile icon={Coins} label="Yig'ilgan badallar" value={formatMoney(company.premiums)} />
        <Tile
          icon={ShieldCheck}
          label="To'langan zararlar"
          value={formatMoney(company.paid)}
          hint={company.subsidy ? `shundan shaharcha qoplagan: ${formatMoney(company.subsidy)}` : undefined}
        />
      </div>

      <section>
        <h3>Ko'rib chiqilishi kerak</h3>
        {pending.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="Yangi da'vo yo'q" description="Sug'urtalangan hovli sug'urta qiymatidan arzonga sotilsa, da'vo shu yerda paydo bo'ladi." />
        ) : (
          pending.map((c) => <ClaimCard key={c._id} claim={c} />)
        )}
      </section>

      {done.length > 0 && (
        <section>
          <h3>Tarix</h3>
          {done.map((c) => <ClaimCard key={c._id} claim={c} />)}
        </section>
      )}
    </div>
  )
}
