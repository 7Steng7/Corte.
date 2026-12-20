/** How a metric is shown. The API stores raw numbers; the panel formats them (es-CO). */
export type MetricFormat = 'integer' | 'percent' | 'days' | 'currency' | 'decimal'
/** Whether a change is read as a share of the previous value (+6,2 %) or as units (+15). */
export type DeltaKind = 'relative' | 'absolute'

const number = (value: number, digits: number) =>
  new Intl.NumberFormat('es-CO', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)

const DIGITS: Record<MetricFormat, number> = { integer: 0, percent: 1, days: 1, currency: 0, decimal: 1 }
/**
 * The value with the decimals people see. Changes and targets are calculated from it, like the
 * API does, so the numbers on the screen always add up at sight.
 */
const shown = (value: number, format: MetricFormat) => Number(value.toFixed(DIGITS[format]))

/** A month can have no data for a metric: that is a dash, never a zero. */
export function formatValue(value: number | null, format: MetricFormat): string {
  if (value === null) return '—'
  switch (format) {
    case 'integer':
      return number(value, 0)
    case 'percent':
      return `${number(value, 1)} %`
    case 'days':
      return `${number(value, 1)} días`
    case 'currency':
      return `$${number(value, 0)}`
    case 'decimal':
      return number(value, 1)
  }
}

export interface Delta {
  text: string
  direction: 'up' | 'down' | 'flat'
  /** True when the change goes the way the business wants. */
  good: boolean
}

/** Change against the previous period: +6,2 %, −1,8 pp, +15. Null when there is nothing to compare. */
export function formatDelta(
  value: number | null,
  previous: number | null,
  format: MetricFormat,
  kind: DeltaKind,
  better: 'higher' | 'lower',
): Delta | null {
  if (value === null || previous === null) return null
  const before = shown(previous, format)
  const diff = shown(value, format) - before
  const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat'
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : ''
  let text: string
  if (format === 'percent') text = `${sign}${number(Math.abs(diff), 1)} pp`
  // Nothing is a share of zero, so that change is written in units.
  else if (kind === 'relative' && before !== 0) text = `${sign}${number(Math.abs((diff / before) * 100), 1)} %`
  else if (format === 'days') text = `${sign}${number(Math.abs(diff), 1)} días`
  else if (format === 'integer') text = `${sign}${number(Math.abs(diff), 0)}`
  else text = `${sign}${number(Math.abs(diff), 1)}`
  const good = direction === 'flat' || (direction === 'up') === (better === 'higher')
  return { text, direction, good }
}

/** True when the value meets the target, reading the target the way the metric says. */
export function meetsTarget(value: number | null, target: number | null, better: 'higher' | 'lower', format: MetricFormat): boolean {
  if (value === null || target === null) return true
  const [seen, goal] = [shown(value, format), shown(target, format)]
  return better === 'higher' ? seen >= goal : seen <= goal
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** "2026-11" → "Noviembre 2026". */
export function periodLabel(period: string): string {
  const [year, month] = period.split('-').map(Number)
  const name = MONTHS[(month ?? 1) - 1] ?? ''
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`
}

/** ISO date → "3 dic 2026, 06:00" in the business time zone. */
export function dateTime(iso: string, timeZone = 'America/Bogota'): string {
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone })
    .format(new Date(iso))
    .replace('.', '')
}

export function dateOnly(iso: string, timeZone = 'America/Bogota'): string {
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric', timeZone }).format(new Date(iso)).replace('.', '')
}
