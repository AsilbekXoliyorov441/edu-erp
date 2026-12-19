import { useState } from 'react'
import { Gift as GiftIconLucide, ExternalLink } from 'lucide-react'
import { Badge } from '@/shared/ui/badge'
import { EmptyState } from '@/shared/ui/empty-state'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/shared/ui/dialog'
import { GiftIcon } from '@/entities/gift/ui/GiftIcon'

/**
 * Catalog grid shared by the Coin Market page and the student-profile redeem panel.
 * `actions(gift, affordable)` renders the trailing control per gift — CRUD, redeem, or nothing.
 * `showLink` reveals the source purchase link in the details modal — teacher views only,
 * since students have no use for where to buy the gift.
 *
 * Uses an auto-fill grid (not fixed viewport breakpoints) so column count adapts to
 * whatever width the *parent* actually gives it — this grid gets embedded in both a
 * full-width page and a narrow split-column panel, and viewport breakpoints alone
 * can't tell those apart.
 */
export function GiftGrid({ gifts, balance = null, actions, showLink = false }) {
  const [selectedGift, setSelectedGift] = useState(null)

  if (gifts.length === 0) {
    return (
      <EmptyState
        icon={GiftIconLucide}
        title="Sovg'alar yo'q"
        description="Hozircha katalogda sovg'a mavjud emas."
      />
    )
  }

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] gap-3">
        {gifts.map((gift) => {
          const affordable = balance == null ? true : balance >= gift.price
          const missing = balance == null ? 0 : Math.max(0, gift.price - balance)
          return (
            <article key={gift.id} className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-brand/50">
              <button
                type="button"
                onClick={() => setSelectedGift(gift)}
                aria-label={`${gift.name} haqida`}
                className="relative flex aspect-[4/3] w-full cursor-pointer items-center justify-center overflow-hidden border-b border-line bg-white"
              >
                {gift.image ? (
                  <img src={gift.image} alt="" className="size-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]" />
                ) : (
                  <GiftIcon icon={gift.icon} className="size-10 text-brand" />
                )}
                {gift.category && (
                  <span className="absolute top-2 left-2 rounded-md bg-surface/95 px-1.5 py-0.5 text-2xs font-medium text-muted shadow-[0_0_0_1px_var(--line)]">
                    {gift.category}
                  </span>
                )}
              </button>
              <div className="flex grow flex-col gap-2 p-3">
                <p className="line-clamp-2 min-h-10 text-sm font-medium text-fg">{gift.name}</p>
                <div className="mt-auto flex items-end justify-between gap-2">
                  <p className="num text-lg leading-none font-semibold text-brand-deep">
                    {gift.price}
                    <span className="ml-1 text-xs font-medium text-muted">coin</span>
                  </p>
                  {actions ? actions(gift, affordable) : null}
                </div>
                {balance != null &&
                  (affordable ? (
                    <p className="text-xs font-medium text-ok">Yetadi</p>
                  ) : (
                    <div className="flex flex-col gap-1">
                      <div className="h-1 overflow-hidden rounded-full bg-control" aria-hidden="true">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (balance / gift.price) * 100)}%` }} />
                      </div>
                      <p className="num text-xs text-muted">Yana {missing} coin kerak</p>
                    </div>
                  ))}
              </div>
            </article>
          )
        })}
      </div>

      <Dialog open={Boolean(selectedGift)} onOpenChange={(open) => !open && setSelectedGift(null)}>
        <DialogContent className="max-w-md">
          {selectedGift && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedGift.name}</DialogTitle>
                <DialogDescription>Sovg'a haqida ma'lumot</DialogDescription>
              </DialogHeader>
              {selectedGift.image ? (
                <img
                  src={selectedGift.image}
                  alt={selectedGift.name}
                  className="max-h-80 w-full rounded-xl border border-line/60 object-contain"
                />
              ) : (
                <div className="flex h-48 items-center justify-center rounded-xl bg-coin-soft text-coin">
                  <GiftIcon icon={selectedGift.icon} className="size-16" />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="coin">{selectedGift.price} coin</Badge>
                {selectedGift.category && <Badge variant="secondary">{selectedGift.category}</Badge>}
              </div>
              {selectedGift.description && (
                <p className="text-sm text-muted">{selectedGift.description}</p>
              )}
              {showLink && selectedGift.link && (
                <a
                  href={selectedGift.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-fit items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                >
                  <ExternalLink className="size-4" /> Link
                </a>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
