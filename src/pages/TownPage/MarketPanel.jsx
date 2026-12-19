import { useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Loader2, Store, Tag, X } from 'lucide-react'
import { playSound } from '@/shared/lib/sound/gameSounds'
import { useTownActions } from '@/entities/town/model/store'
import { BUILDING_KINDS, CAR_MODELS, DISTRICTS, MARKET, PLOT_BY_ID, PLOT_SIZES, estimateValue, formatMoney } from '@/shared/config/town'

const DEAL_STARTED = "🤝 Bitim boshlandi! Hujjatlar rasmiylashtirilmoqda — 1 soatdan keyin sizniki bo'ladi"

function usePending() {
  const [busy, setBusy] = useState(false)
  const run = async (fn, okMsg) => {
    setBusy(true)
    try {
      await fn()
      if (okMsg) {
        playSound('cash')
        toast.success(okMsg)
      }
      return true
    } catch (err) {
      toast.error(err?.data ?? 'Xatolik yuz berdi')
      return false
    } finally {
      setBusy(false)
    }
  }
  return [run, busy]
}

/** Price box: suggested value, quick ×0.8 / ×1 / ×1.5 / ×2 buttons, or type your own. */
export function PriceSetter({ suggested, current, onList, onUnlist, busy, what }) {
  const [value, setValue] = useState(String(current ?? suggested))
  const price = Math.round(Number(value.replace(/[^\d]/g, '')) || 0)
  const valid = price >= MARKET.MIN_PRICE && price <= MARKET.MAX_PRICE
  return (
    <div>
      <p>
        <Tag /> {current ? `Sotuvda: ${formatMoney(current)}` : `${what}ni sotish`}
      </p>
      <p>Taxminiy qiymati: {formatMoney(suggested)} — narxni o'zingiz belgilaysiz.</p>
      <div>
        {[0.8, 1, 1.5, 2].map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setValue(String(Math.round((suggested * k) / 100) * 100))}
          >
            ×{k}
          </button>
        ))}
      </div>
      <div>
        <div>
          <span>$</span>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            inputMode="numeric"
            aria-label="Narx"
          />
        </div>
        <button
          type="button"
          onClick={() => onList(price)}
          disabled={!valid || busy}
        >
          {busy ? <Loader2 /> : current ? 'Yangilash' : "Sotuvga qo'yish"}
        </button>
      </div>
      {current && (
        <button type="button" onClick={onUnlist} disabled={busy}>
          Sotuvdan olish
        </button>
      )}
    </div>
  )
}

/** Owner panel section: list this plot (with its building) for sale. */
export function SellPlotBox({ plotId, owned }) {
  const actions = useTownActions()
  const [run, busy] = usePending()
  const plot = PLOT_BY_ID[plotId]
  if (owned.inDeal) {
    return (
      <p>
        ⏳ Bu hovli sotilmoqda — bitim jarayonida. Yuqoridagi sariq oynada qancha vaqt qolganini ko'rasiz va kerak bo'lsa bekor qilasiz.
      </p>
    )
  }
  return (
    <PriceSetter
      what="Hovli"
      suggested={estimateValue(plot, owned)}
      current={owned.salePrice}
      busy={busy}
      onList={(price) => run(() => actions.listPlot(plotId, price), `🏷️ Hovli №${plot.number} sotuvga qo'yildi`)}
      onUnlist={() => run(() => actions.listPlot(plotId, null))}
    />
  )
}

/** Buying a plot another player listed. */
export function BuyListedPlot({ plotId, owned, money }) {
  const actions = useTownActions()
  const [run, busy] = usePending()
  const plot = PLOT_BY_ID[plotId]
  const k = BUILDING_KINDS[owned.kind ?? 'house']
  if (owned.inDeal) {
    return (
      <p>
        ⏳ Bu hovlini hozir boshqa xaridor sotib olyapti — bitim rasmiylashtirilmoqda.
      </p>
    )
  }
  return (
    <div>
      <p>🏷️ Sotuvda: {formatMoney(owned.salePrice)}</p>
      <p>
        Taxminiy qiymati {formatMoney(estimateValue(plot, owned))}
        {owned.floors ? ` • ${k.icon} ${k.name}, ${owned.floors} qavat` : ''}. Xarid 1 soat rasmiylashtiriladi: pulingiz shu vaqt bankda turadi, keyin @{owned.ownerName}ga o'tadi.
      </p>
      <button
        type="button"
        disabled={busy || money < owned.salePrice}
        onClick={() => run(() => actions.buyListedPlot(plotId, owned.salePrice), DEAL_STARTED)}
      >
        {busy ? <Loader2 /> : '🤝'} Sotib olish
      </button>
      {money < owned.salePrice && <p>Yana {formatMoney(owned.salePrice - money)} kerak</p>}
    </div>
  )
}

/** The town market: every plot and car players have put up for sale, plus your own car
 * listing. */
export function MarketPanel({ town, onClose, onShowPlot }) {
  const actions = useTownActions()
  const [run, busy] = usePending()
  const me = town.me
  const plots = town.plots.filter((p) => p.salePrice && p.ownerId !== me.id).sort((a, b) => a.salePrice - b.salePrice)
  const myPlots = town.plots.filter((p) => p.salePrice && p.ownerId === me.id)
  const cars = town.players.filter((p) => p.carSalePrice && p.id !== me.id && p.car)
  const myCarModel = me.car ? CAR_MODELS.find((c) => c.id === me.car.model) : null
  const tradeIn = myCarModel ? Math.round(myCarModel.price / 2) : 0

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}  onClick={onClose}>
      <motion.div
        initial={{ scale: 0.95, y: 16 }}
        animate={{ scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div>
            <p>
              <Store /> Bozor
            </p>
            <p>O'yinchilar sotayotgan hovlilar va mashinalar — narxni egasi qo'yadi</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Yopish">
            <X />
          </button>
        </div>

        <div>
          <section>
            <p>🏡 Hovli va binolar • {plots.length}</p>
            {plots.length === 0 && <p>Hozircha hech kim hovli sotmayapti.</p>}
            {plots.map((p) => {
              const plot = PLOT_BY_ID[p.plotId]
              const k = BUILDING_KINDS[p.kind ?? 'house']
              const d = DISTRICTS[plot.district]
              const value = estimateValue(plot, p)
              const deal = p.salePrice < value * 0.9
              return (
                <div key={p.plotId}>
                  <span  style={{ background: d.color }} />
                  <div>
                    <p>
                      Hovli №{plot.number} {p.floors ? `• ${k.icon} ${p.floors} qavat` : ''}
                      {deal && <span>ARZON</span>}
                    </p>
                    <p>
                      {d.name} • {PLOT_SIZES[plot.size].name} • @{p.ownerName} • qiymati {formatMoney(value)}
                    </p>
                  </div>
                  <div>
                    <p>{formatMoney(p.salePrice)}</p>
                    {p.inDeal && <span>SOTILMOQDA</span>}
                    <div>
                      <button type="button" onClick={() => onShowPlot(p.plotId)}>
                        Ko'rish
                      </button>
                      <button
                        type="button"
                        disabled={busy || p.inDeal || me.money < p.salePrice}
                        onClick={() => run(() => actions.buyListedPlot(p.plotId, p.salePrice), DEAL_STARTED)}
                      >
                        Olish
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </section>

          <section>
            <p>🚗 Mashinalar • {cars.length}</p>
            {cars.length === 0 && <p>Hozircha hech kim mashina sotmayapti.</p>}
            {cars.map((p) => {
              const model = CAR_MODELS.find((c) => c.id === p.car.model)
              return (
                <div key={p.id}>
                  <span  style={{ background: `radial-gradient(circle at 30% 30%, #fff8, ${p.car.color} 50%)` }} />
                  <div>
                    <p>{model?.name ?? 'Mashina'}</p>
                    <p>
                      @{p.nickname} • salonda {formatMoney(model?.price ?? 0)}
                      {tradeIn ? ` • eski mashinangiz uchun +${formatMoney(tradeIn)} qaytadi` : ''}
                    </p>
                  </div>
                  <div>
                    <p>{formatMoney(p.carSalePrice)}</p>
                    <button
                      type="button"
                      disabled={busy || me.money < p.carSalePrice}
                      onClick={() => run(() => actions.buyListedCar(p.id, p.carSalePrice), DEAL_STARTED)}
                    >
                      Olish
                    </button>
                  </div>
                </div>
              )
            })}
          </section>

          <section>
            <p>Mening e'lonlarim</p>
            {myPlots.map((p) => (
              <button
                key={p.plotId}
                type="button"
                onClick={() => onShowPlot(p.plotId)}
              >
                <span>Hovli №{PLOT_BY_ID[p.plotId].number}</span>
                <span>{formatMoney(p.salePrice)} →</span>
              </button>
            ))}
            {me.car && me.carInDeal ? (
              <p>
                ⏳ Mashinangiz sotilmoqda — bitim jarayonida.
              </p>
            ) : me.car ? (
              <PriceSetter
                what="Mashina"
                suggested={Math.round(((myCarModel?.price ?? 10_000) * 0.75) / 100) * 100}
                current={town.players.find((p) => p.id === me.id)?.carSalePrice}
                busy={busy}
                onList={(price) => run(() => actions.listCar(price), "🏷️ Mashinangiz sotuvga qo'yildi")}
                onUnlist={() => run(() => actions.listCar(null))}
              />
            ) : (
              <p>Mashinangiz yo'q.</p>
            )}
            <p>Hovlini sotish uchun uni xaritada bosing → «Hovlini sotish».</p>
          </section>
        </div>
      </motion.div>
    </motion.div>
  )
}
