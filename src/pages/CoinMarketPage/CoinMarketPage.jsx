import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, PenLine, Search, ShoppingBag, ShoppingCart } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { GiftGrid } from '@/widgets/GiftGrid/GiftGrid'
import { GiftFormDialog } from '@/features/manage-gifts/ui/GiftFormDialog'
import { AdjustPricesDialog } from '@/features/manage-gifts/ui/AdjustPricesDialog'
import { DeleteGiftDialog } from '@/features/manage-gifts/ui/DeleteGiftDialog'
import { useAuthStore } from '@/entities/session/model/store'
import { useGiftStore } from '@/entities/gift/model/store'
import { useStudentStore } from '@/entities/student/model/store'
import { useTransactionStore } from '@/entities/transaction/model/store'
import { useGiftOrders } from '@/entities/gift-order/model/store'
import { getReservedCoins } from '@/entities/gift-order/model/status'
import { OrderGiftDialog } from '@/features/order-gift/ui/OrderGiftDialog'
import { getStudentBalance } from '@/shared/lib/stats'
import { ROLES, ROUTES } from '@/shared/config/constants'

export function CoinMarketPage() {
  const role = useAuthStore((s) => s.role)
  const userId = useAuthStore((s) => s.userId)
  const gifts = useGiftStore((s) => s.items)
  const students = useStudentStore((s) => s.items)
  const transactions = useTransactionStore((s) => s.items)

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState('none')

  const isTeacher = role === ROLES.TEACHER
  const currentStudent = !isTeacher ? students.find((s) => s.id === userId) : null
  const balance = currentStudent ? getStudentBalance(currentStudent.id, transactions) : null
  const { items: orders } = useGiftOrders()
  const reserved = !isTeacher ? getReservedCoins(orders, userId) : 0
  const available = balance != null ? balance - reserved : null

  const categories = useMemo(() => [...new Set(gifts.map((g) => g.category).filter(Boolean))].sort(), [gifts])

  const visibleGifts = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = gifts.filter((gift) => {
      const matchesSearch = !query || gift.name.toLowerCase().includes(query)
      const matchesCategory = category === 'all' || gift.category === category
      return matchesSearch && matchesCategory
    })
    if (sort === 'price-asc') return [...filtered].sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') return [...filtered].sort((a, b) => b.price - a.price)
    return filtered
  }, [gifts, search, category, sort])

  return (
    <div>
      <div>
        {isTeacher ? (
          <p>{visibleGifts.length} ta mahsulot</p>
        ) : (
          <div>
            {available != null && (
              <span>
                Ishlatish mumkin: <b>{available} coin</b>
              </span>
            )}
            {reserved > 0 && (
              <span>
                Band qilingan: <b>{reserved} coin</b>
              </span>
            )}
          </div>
        )}
        {!isTeacher && (
          <Button asChild variant="outline">
            <Link to={ROUTES.ORDERS}>
              <ShoppingBag /> Buyurtmalarim
            </Link>
          </Button>
        )}
        {isTeacher && (
          <div>
            <AdjustPricesDialog gifts={gifts} categories={categories} />
            <GiftFormDialog
              trigger={
                <Button>
                  <Plus /> Sovg'a qo'shish
                </Button>
              }
            />
          </div>
        )}
      </div>

      <div>
        <div>
          <Search />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Sovg'a qidirish..." />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger>
            <SelectValue placeholder="Kategoriya" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Barcha kategoriyalar</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger>
            <SelectValue placeholder="Saralash" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Saralashsiz</SelectItem>
            <SelectItem value="price-asc">Narx: arzondan qimmatga</SelectItem>
            <SelectItem value="price-desc">Narx: qimmatdan arzonga</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
          <GiftGrid
            gifts={visibleGifts}
            balance={isTeacher ? null : available}
            showLink={isTeacher}
            actions={
              isTeacher
                ? (gift) => (
                    <div>
                      <GiftFormDialog
                        gift={gift}
                        trigger={
                          <Button size="icon" variant="ghost"  aria-label="Tahrirlash">
                            <PenLine />
                          </Button>
                        }
                      />
                      <DeleteGiftDialog gift={gift} />
                    </div>
                  )
                : (gift, affordable) =>
                    affordable && available != null ? (
                      <OrderGiftDialog
                        gift={gift}
                        available={available}
                        trigger={
                          <Button size="sm">
                            <ShoppingCart /> Olish
                          </Button>
                        }
                      />
                    ) : null
            }
          />
      </div>
    </div>
  )
}
