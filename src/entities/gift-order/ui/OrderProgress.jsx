import { Check } from 'lucide-react'

const STEPS = [
  { key: 'pending', label: "So'rov yuborildi" },
  { key: 'ordered', label: 'Buyurtma berildi' },
  { key: 'delivered', label: 'Topshirildi' },
]
const STEP_INDEX = { pending: 0, ordered: 1, delivered: 2 }

/** Three-step tracker for an order in progress. Closed orders (rejected/cancelled) don't
 * use it — they show a status badge instead. */
export function OrderProgress({ status }) {
  const current = STEP_INDEX[status]
  if (current == null) return null
  return (
    <ol  aria-label="Buyurtma holati">
      {STEPS.map((step, index) => {
        const done = index <= current
        return (
          <li key={step.key}>
            <span
            >
              {done ? <Check  strokeWidth={3} /> : index + 1}
            </span>
            <span>
              {step.label}
            </span>
            {index < STEPS.length - 1 && (
              <span />
            )}
          </li>
        )
      })}
    </ol>
  )
}
