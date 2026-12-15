/** How a metric is shown. The API stores raw numbers; the panel formats them (es-CO). */
export type MetricFormat = 'integer' | 'percent' | 'days' | 'currency' | 'decimal'
/** Whether a change is read as a share of the previous value (+6,2 %) or as units (+15). */
export type DeltaKind = 'relative' | 'absolute'

const number = (value: number, digits: number) =>
  new Intl.NumberFormat('es-CO', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value)

export function formatValue(value: number, format: MetricFormat): string {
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

/** Change against the previous period, as the mockups write it: +6,2 %, −1,8 pp, +15. */
export function formatDelta(
  value: number,
  previous: number,
  format: MetricFormat,
  kind: DeltaKind,
  better: 'higher' | 'lower',
): Delta {
  const diff = value - previous
  const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat'
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : ''
  let text: string
  if (format === 'percent') text = `${sign}${number(Math.abs(diff), 1)} pp`
  else if (kind === 'relative') text = `${sign}${number(Math.abs((diff / previous) * 100), 1)} %`
  else if (format === 'days') text = `${sign}${number(Math.abs(diff), 1)} días`
  else if (format === 'integer') text = `${sign}${number(Math.abs(diff), 0)}`
  else text = `${sign}${number(Math.abs(diff), 1)}`
  const good = direction === 'flat' || (direction === 'up') === (better === 'higher')
  return { text, direction, good }
}

/** True when the value meets the target, reading the target the way the metric says. */
export function meetsTarget(value: number, target: number | null, better: 'higher' | 'lower'): boolean {
  if (target === null) return true
  return better === 'higher' ? value >= target : value <= target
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
