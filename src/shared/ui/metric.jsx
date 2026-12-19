import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/shared/lib/utils'


/** A thin bar that says how full something is; the number beside it is the truth. */
export function Bar({ value, tone = 'brand', className }) {
  const pct = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-control', className)} aria-hidden="true">
      <div
        className={cn('h-full rounded-full', tone === 'ok' ? 'bg-ok' : tone === 'warn' ? 'bg-warn' : tone === 'danger' ? 'bg-danger' : 'bg-brand')}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}


const KPI_TONES = {
  brand: 'text-white bg-[linear-gradient(135deg,#1d4ed8,#2563eb_45%,#3b82f6)] shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_3px_0_#1e40af,0_8px_14px_-6px_rgb(37_99_235/.55)]',
  coin: 'text-white bg-[linear-gradient(135deg,#ea580c,#f59e0b)] shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_3px_0_#c2410c,0_8px_14px_-6px_rgb(234_88_12/.45)]',
  ok: 'text-white bg-[linear-gradient(135deg,#059669,#34d399)] shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_3px_0_#047857,0_8px_14px_-6px_rgb(5_150_105/.45)]',
  info: 'text-white bg-[linear-gradient(135deg,#0284c7,#38bdf8)] shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_3px_0_#0369a1,0_8px_14px_-6px_rgb(14_165_233/.5)]',
  pink: 'text-white bg-[linear-gradient(135deg,#1e3a8a,#2563eb)] shadow-[inset_0_1px_0_rgb(255_255_255/.3),0_3px_0_#172554,0_8px_14px_-6px_rgb(30_58_138/.5)]',
}

/** One figure, what it is, and what it is next to: the change, a bar, or a link. A coloured icon bubble says which kind it is. */
export function Kpi({ label, value, unit, note, delta, bar, barTone, to, icon: Icon, tone = 'brand' }) {
  const body = (
    <>
      <span className="flex items-center gap-2.5">
        {Icon && (
          <span className={cn('flex size-[34px] shrink-0 items-center justify-center rounded-[10px]', KPI_TONES[tone] ?? KPI_TONES.brand)}>
            <Icon className="size-[18px]" strokeWidth={2} aria-hidden="true" />
          </span>
        )}
        <span className="text-xs font-semibold text-muted">{label}</span>
      </span>
      <span className="mt-1 flex items-baseline gap-1.5">
        <span className="num text-[28px] leading-8 font-bold tracking-[-0.03em] text-fg">{value}</span>
        {unit && <span className="text-sm font-medium text-muted">{unit}</span>}
        {delta != null && delta !== 0 && (
          <span className={cn('num ml-auto inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold', delta > 0 ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn')}>
            {delta > 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {Math.abs(delta)}%
          </span>
        )}
      </span>
      {bar != null && <Bar value={bar} tone={barTone} className="mt-1 h-2" />}
      {note && <span className="text-xs text-faint">{note}</span>}
    </>
  )
  const cls = 'flex min-w-0 flex-col gap-1.5 rounded-2xl border border-line bg-surface p-4 shadow-soft'
  return to ? (
    <Link to={to} className={cn(cls, 'transition-all hover:-translate-y-0.5 hover:border-brand/40')}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}
