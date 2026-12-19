import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Percent, TrendingUp } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { useGiftStore } from '@/entities/gift/model/store'
import { cn } from '@/shared/lib/utils'

const QUICK = [5, 9, 10, 15, 20]
const nextPrice = (price, percent, step) => Math.max(1, Math.round((price * (1 + percent / 100)) / step) * step)

/** Director: raise (or lower) every gift's coin price by a percent, with a before → after
 * preview of every product before anything is saved. */
export function AdjustPricesDialog({ gifts, categories }) {
  const adjustPrices = useGiftStore((s) => s.adjustPrices)
  const [open, setOpen] = useState(false)
  const [percent, setPercent] = useState('9')
  const [category, setCategory] = useState('all')
  const [roundTo, setRoundTo] = useState('1')
  const [busy, setBusy] = useState(false)

  const p = Number(percent)
  const valid = Number.isFinite(p) && p !== 0 && p >= -90 && p <= 500
  const step = Number(roundTo)
  const scoped = useMemo(() => gifts.filter((g) => category === 'all' || g.category === category), [gifts, category])
  const rows = valid ? scoped.map((g) => ({ g, next: nextPrice(g.price, p, step) })) : []
  const changed = rows.filter((r) => r.next !== r.g.price).length

  const apply = async () => {
    setBusy(true)
    try {
      const res = await adjustPrices({ percent: p, roundTo: step, category: category === 'all' ? undefined : category })
      toast.success(`${res.changed} ta mahsulot narxi ${p > 0 ? '+' : ''}${p}% o'zgartirildi`)
      setOpen(false)
    } catch (err) {
      toast.error(err?.data ?? "O'zgartirib bo'lmadi")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-1.5">
          <TrendingUp className="size-4" /> Narxlarni oshirish
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Narxlarni foizda o'zgartirish</DialogTitle>
          <DialogDescription>Masalan +9%: 500 coin → 545 coin. Berilgan buyurtmalar eski narxida qoladi. Kamaytirish uchun minus yozing.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="adj-percent">Foiz</Label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-28">
                <Input id="adj-percent" type="number" step="0.5" value={percent} onChange={(e) => setPercent(e.target.value)} className="pr-8" />
                <Percent className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              </div>
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setPercent(String(q))}
                  className={cn('h-9 cursor-pointer rounded-lg border px-3 text-sm font-semibold', p === q ? 'border-accent bg-primary text-on-primary' : 'border-line hover:bg-accent-soft')}
                >
                  +{q}%
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Qaysi mahsulotlar</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger aria-label="Kategoriya">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Hammasi ({gifts.length})</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Yaxlitlash</Label>
              <Select value={roundTo} onValueChange={setRoundTo}>
                <SelectTrigger aria-label="Yaxlitlash">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 coinga (545)</SelectItem>
                  <SelectItem value="5">5 coinga (545, 550…)</SelectItem>
                  <SelectItem value="10">10 coinga (550)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {valid ? (
            <div className="rounded-xl border border-line">
              <p className="border-b border-line px-3 py-2 text-xs font-semibold text-muted">
                Oldindan ko'rish · {changed} / {scoped.length} ta mahsulot o'zgaradi
              </p>
              <ul className="max-h-64 divide-y divide-line overflow-y-auto">
                {rows.map(({ g, next }) => (
                  <li key={g.id} className="flex items-center justify-between gap-3 px-3 py-1.5 text-sm">
                    <span className="min-w-0 truncate text-fg">{g.name}</span>
                    <span className="num shrink-0">
                      <span className="text-muted line-through">{g.price}</span> → <b className={p > 0 ? 'text-danger' : 'text-ok'}>{next}</b>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-danger">Foiz -90 dan 500 gacha bo'lsin (0 emas).</p>
          )}
        </div>
        <DialogFooter>
          <Button onClick={apply} disabled={busy || !valid || changed === 0}>
            {busy && <Loader2 className="size-4 animate-spin" />} {changed} ta narxni o'zgartirish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
