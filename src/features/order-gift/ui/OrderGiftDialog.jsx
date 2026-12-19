import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { CheckCircle2, Coins, KeyRound, Lock, ShieldCheck } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { PinInput } from '@/shared/ui/pin-input'
import { GiftThumb } from '@/entities/gift-order/ui/GiftThumb'
import { useGiftOrderActions, useMyPinStatus } from '@/entities/gift-order/model/store'
import { ROUTES } from '@/shared/config/constants'

function formatLock(lockedUntil) {
  const minutes = Math.max(1, Math.ceil((lockedUntil - Date.now()) / 60000))
  return `${minutes} daqiqa`
}

function Row({ label, value }) {
  return (
    <div>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}

/** Student-side gift order: confirms with the student's own purchase PIN (sets one up on the
 * first order). Coins are only reserved here — they are deducted once the teacher confirms. */
export function OrderGiftDialog({ gift, available, trigger }) {
  const [open, setOpen] = useState(false)
  const [pin, setPin] = useState('')
  const [pinRepeat, setPinRepeat] = useState('')
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const pinStatus = useMyPinStatus()
  const { placeOrder, setPin: savePin } = useGiftOrderActions()

  const needsSetup = pinStatus && !pinStatus.hasPin
  const locked = pinStatus?.lockedUntil
  const after = available - gift.price

  const handleOpenChange = (next) => {
    setOpen(next)
    if (next) {
      setPin('')
      setPinRepeat('')
      setComment('')
      setDone(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (pin.length < 4) return toast.error('PIN kamida 4 ta raqam')
    if (needsSetup && pin !== pinRepeat) return toast.error('PIN-kodlar mos kelmadi')

    setSubmitting(true)
    try {
      if (needsSetup) await savePin(pin)
      await placeOrder(gift.id, pin, comment)
      setDone(true)
    } catch (err) {
      toast.error(err.data ?? "Buyurtma yuborilmadi. Qayta urinib ko'ring")
      setPin('')
      setPinRepeat('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        {done ? (
          <div>
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              <CheckCircle2 />
            </motion.div>
            <div>
              <DialogTitle>Buyurtma yuborildi!</DialogTitle>
              <DialogDescription>
                <b>{gift.name}</b> so'rovi ustozingizga yuborildi. Ustoz "Buyurtma berdim" deb
                tasdiqlagach balansingizdan <b>{gift.price} coin</b> yechiladi. Holatini
                bildirishnomalarda kuzatib borasiz.
              </DialogDescription>
            </div>
            <div>
              <Button asChild variant="outline">
                <Link to={ROUTES.ORDERS}>Buyurtmalarim</Link>
              </Button>
              <Button  onClick={() => setOpen(false)}>
                Yopish
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Sovg'a buyurtma qilish</DialogTitle>
              <DialogDescription>Buyurtmani shaxsiy PIN-kodingiz bilan tasdiqlang.</DialogDescription>
            </DialogHeader>

            <div>
              <div>
                <GiftThumb image={gift.image} icon={gift.icon} name={gift.name} />
                <div>
                  <p>{gift.name}</p>
                  <p>
                    <Coins /> {gift.price} coin
                  </p>
                </div>
              </div>

              <div>
                <Row label="Mavjud coin" value={`${available} coin`} />
                <Row label="Sovg'a narxi" value={`− ${gift.price} coin`} />
                <div />
                <Row
                  label="Tasdiqlangandan keyin"
                  value={`${after} coin`}
                  strong
                />
              </div>

              <div>
                <Label htmlFor="order-comment">Izoh (ixtiyoriy)</Label>
                <Textarea
                  id="order-comment"
                  value={comment}
                  maxLength={300}
                  rows={2}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Masalan: o'lchami M, qora rangda, juma kuni olaman"
                />
                <p>{comment.length}/300</p>
              </div>

              {locked ? (
                <p>
                  <Lock />
                  PIN ko'p marta noto'g'ri kiritilgani uchun buyurtma {formatLock(locked)}ga bloklandi.
                </p>
              ) : needsSetup ? (
                <div>
                  <p>
                    <ShieldCheck />
                    <span>
                      Birinchi buyurtma: <b>xarid PIN-kodini o'rnating</b>. Bu kodni faqat siz bilasiz — uni hech kimga
                      aytmang. Hisobingizga boshqa birov kirsa ham, PIN-siz sizning coinlaringizga sovg'a ola olmaydi.
                    </span>
                  </p>
                  <div>
                    <Label htmlFor="order-pin-new">Yangi PIN (4–6 raqam)</Label>
                    <PinInput id="order-pin-new" value={pin} onChange={setPin} placeholder="••••" autoFocus />
                  </div>
                  <div>
                    <Label htmlFor="order-pin-repeat">PIN-ni takrorlang</Label>
                    <PinInput id="order-pin-repeat" value={pinRepeat} onChange={setPinRepeat} placeholder="••••" />
                  </div>
                </div>
              ) : (
                <div>
                  <Label htmlFor="order-pin">
                    <KeyRound /> Xarid PIN-kodi
                  </Label>
                  <PinInput id="order-pin" value={pin} onChange={setPin} placeholder="PIN-ni kiriting" autoFocus />
                  <p>PIN-ni unutgan bo'lsangiz, ustozingizdan tiklashni so'rang.</p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="submit"  disabled={submitting || !pinStatus || Boolean(locked) || after < 0}>
                <ShieldCheck />
                {submitting ? 'Yuborilmoqda...' : needsSetup ? "PIN o'rnatish va buyurtma berish" : 'Buyurtma berish'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
