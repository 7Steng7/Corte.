import { formatDelta, formatValue, meetsTarget } from '@/shared/lib/format'
import { DeltaText, Sparkline } from '@/shared/ui/charts'
import { Pill } from '@/shared/ui/Page'
import type { MetricSnapshot } from './api'

export function MetricCard({ metric, compact = false }: { metric: MetricSnapshot; compact?: boolean }) {
  const ok = meetsTarget(metric.value, metric.target, metric.better, metric.format)
  const delta = formatDelta(metric.value, metric.previous, metric.format, metric.delta_kind, metric.better)
  return (
    <article className={`flex min-w-0 flex-col gap-1.5 rounded-xl border bg-surface p-3 md:p-4 ${ok ? 'border-line' : 'border-warn-line'}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs text-muted md:text-sm">{metric.name}</h3>
        {!ok && !compact && <span className="hidden md:inline"><Pill>No cumple</Pill></span>}
      </div>
      <div className="flex items-end justify-between gap-2">
        <span className="num text-xl font-medium tracking-tight whitespace-nowrap md:text-[28px]">{formatValue(metric.value, metric.format)}</span>
        {!compact && (
          <span className="hidden md:block">
            <Sparkline values={metric.history} alert={!ok} />
          </span>
        )}
      </div>
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
        {delta ? (
          <>
            <DeltaText delta={delta} />
            {!compact && <span className="hidden md:inline">vs. mes anterior</span>}
          </>
        ) : (
          <span>{metric.value === null ? 'Sin datos este mes' : 'Sin mes anterior'}</span>
        )}
        {!compact && metric.target !== null && <span className="hidden md:inline">· Meta {formatValue(metric.target, metric.format)}</span>}
      </p>
    </article>
  )
}
