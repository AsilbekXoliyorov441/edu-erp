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
      <div>
        {gifts.map((gift) => {
          const affordable = balance == null ? true : balance >= gift.price
          const missing = balance == null ? 0 : Math.max(0, gift.price - balance)
          return (
            <article key={gift.id}>
              <button
                type="button"
                onClick={() => setSelectedGift(gift)}
                aria-label={`${gift.name} haqida`}
              >
                {gift.image ? (
                  <img src={gift.image} alt="" />
                ) : (
                  <GiftIcon icon={gift.icon} />
                )}
                {gift.category && (
                  <span>
                    {gift.category}
                  </span>
                )}
              </button>
              <div>
                <p>{gift.name}</p>
                <div>
                  <p>
                    {gift.price}
                    <span>coin</span>
                  </p>
                  {actions ? actions(gift, affordable) : null}
                </div>
                {balance != null &&
                  (affordable ? (
                    <p>Yetadi</p>
                  ) : (
                    <div>
                      <div  aria-hidden="true">
                        <div  style={{ width: `${Math.min(100, (balance / gift.price) * 100)}%` }} />
                      </div>
                      <p>Yana {missing} coin kerak</p>
                    </div>
                  ))}
              </div>
            </article>
          )
        })}
      </div>

      <Dialog open={Boolean(selectedGift)} onOpenChange={(open) => !open && setSelectedGift(null)}>
        <DialogContent>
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
                />
              ) : (
                <div>
                  <GiftIcon icon={selectedGift.icon} />
                </div>
              )}
              <div>
                <Badge variant="coin">{selectedGift.price} coin</Badge>
                {selectedGift.category && <Badge variant="secondary">{selectedGift.category}</Badge>}
              </div>
              {selectedGift.description && (
                <p>{selectedGift.description}</p>
              )}
              {showLink && selectedGift.link && (
                <a
                  href={selectedGift.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink /> Link
                </a>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
