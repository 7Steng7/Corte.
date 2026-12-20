import type { Delta } from '@/shared/lib/format'

export function DeltaText({ delta }: { delta: Delta | null }) {
  if (!delta) return <span className="text-muted">—</span>
  const arrow = delta.direction === 'up' ? '▲' : delta.direction === 'down' ? '▼' : '='
  return (
    <span className={`num text-[13px] font-medium whitespace-nowrap ${delta.good ? 'text-good' : 'text-bad'}`}>
      <span aria-hidden="true">{arrow} </span>
      {delta.text}
    </span>
  )
}

/** A small line of the last months. Decorative: the numbers are written next to it. */
export function Sparkline({ values, alert = false }: { values: number[]; alert?: boolean }) {
  if (values.length < 2) return null
  const width = 120
  const height = 32
  const min = Math.min(...values)
  const max = Math.max(...values)
  const points = values.map((v, i) => [
    (i * width) / Math.max(values.length - 1, 1),
    height - 2 - ((v - min) / (max - min || 1)) * (height - 4),
  ])
  const last = points.at(-1) ?? [0, 0]
  const color = alert ? 'var(--color-warn)' : 'var(--color-accent)'
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="shrink-0">
      <polyline points={points.map((p) => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={2.8} fill={color} />
    </svg>
  )
}

/**
 * Horizontal bars with the value written at the end. `from` cuts the scale (70 for percentages
 * near the target) and the scale is said in words next to the chart.
 */
export function BarList({
  rows,
  format,
  highlight,
  target,
  from = 0,
  to,
}: {
  rows: { label: string; value: number }[]
  format: (value: number) => string
  highlight?: (row: { label: string; value: number }) => boolean
  target?: number | null
  from?: number
  to?: number
}) {
  const top = to ?? Math.max(...rows.map((r) => r.value), target ?? 0)
  const pct = (v: number) => `${Math.max(0, Math.min(100, ((v - from) / (top - from || 1)) * 100))}%`
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => {
        const strong = highlight?.(row) ?? false
        return (
          <li key={row.label} className="grid grid-cols-[84px_minmax(0,1fr)_64px] items-center gap-3 text-sm">
            <span className="truncate">{row.label}</span>
            <span className="relative h-3.5 rounded bg-canvas">
              <span className={`absolute inset-y-0 left-0 rounded ${strong ? 'bg-warn' : 'bg-accent'}`} style={{ width: pct(row.value) }} />
              {target != null && <span className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: pct(target) }} />}
            </span>
            <span className={`num text-right ${strong ? 'text-warn-text' : ''}`}>{format(row.value)}</span>
          </li>
        )
      })}
    </ul>
  )
}
