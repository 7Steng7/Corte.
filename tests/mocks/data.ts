import type { Session } from '@/features/auth/api'
import type { Metric } from '@/features/metrics/api'
import type { MetricSnapshot, Overview } from '@/features/overview/api'
import type { BankQuestion } from '@/features/questions/api'
import type { Report } from '@/features/reports/api'
import type { Settings } from '@/features/settings/api'
import type { Source } from '@/features/sources/api'
import { DEMO_EMAIL } from '@/shared/demo'
import { formatDelta, formatValue, periodLabel } from '@/shared/lib/format'
import { reportPdf } from './pdf'

// A fictitious operations company. Every number here is sample data.

export const session: Session = {
  user: { id: 'u1', name: 'Analista de ejemplo', email: DEMO_EMAIL },
  company: { id: 'co1', name: 'Operaciones Ejemplo SAS', timezone: 'America/Bogota' },
}

export const metrics: Metric[] = [
  { id: 'm1', name: 'Pedidos despachados', source_id: 's1', operation: 'count', column: null, condition: null, filters: [{ column: 'estado', op: 'neq', value: 'Cancelado' }], dimensions: ['region', 'canal'], target: 12000, better: 'higher', format: 'integer', delta_kind: 'relative' },
  { id: 'm2', name: 'Entregas a tiempo', source_id: 's1', operation: 'percent', column: null, condition: { column: 'entregado_a_tiempo', op: 'eq', value: 'Sí' }, filters: [{ column: 'estado', op: 'neq', value: 'Cancelado' }], dimensions: ['region', 'bodega', 'canal'], target: 95, better: 'higher', format: 'percent', delta_kind: 'absolute' },
  { id: 'm3', name: 'Tiempo promedio de entrega', source_id: 's1', operation: 'avg', column: 'dias_entrega', condition: null, filters: [{ column: 'estado', op: 'eq', value: 'Entregado' }], dimensions: ['region', 'canal'], target: 2.5, better: 'lower', format: 'days', delta_kind: 'absolute' },
  { id: 'm4', name: 'Quiebres de stock', source_id: 's2', operation: 'count', column: null, condition: null, filters: [{ column: 'quiebre', op: 'eq', value: 'Sí' }], dimensions: ['bodega'], target: 20, better: 'lower', format: 'integer', delta_kind: 'absolute' },
  { id: 'm5', name: 'Rotación de inventario', source_id: 's2', operation: 'avg', column: 'rotacion', condition: null, filters: [], dimensions: ['bodega'], target: 4, better: 'higher', format: 'decimal', delta_kind: 'absolute' },
  { id: 'm6', name: 'Costo logístico por pedido', source_id: 's3', operation: 'avg', column: 'costo_pedido', condition: null, filters: [], dimensions: ['region'], target: 18500, better: 'lower', format: 'currency', delta_kind: 'relative' },
]

const HISTORY: Record<string, number[]> = {
  m1: [10100, 10400, 10900, 10600, 11200, 11000, 11500, 11300, 11900, 11600, 11752, 12480],
  m2: [94.1, 94.6, 93.8, 95.2, 94.9, 93.6, 94.4, 95.0, 93.9, 94.2, 93.2, 91.4],
  m3: [2.4, 2.3, 2.4, 2.2, 2.3, 2.4, 2.3, 2.2, 2.3, 2.3, 2.3, 2.6],
  m4: [18, 21, 16, 19, 22, 17, 20, 18, 23, 19, 22, 37],
  m5: [3.6, 3.7, 3.8, 3.7, 3.9, 3.8, 3.9, 4.0, 3.8, 3.9, 3.9, 4.1],
  m6: [18100, 18000, 18300, 18200, 18400, 18100, 18300, 18200, 18500, 18300, 18200, 18900],
}

export function snapshots(period: string): MetricSnapshot[] {
  const shift = 11 - Number(period.slice(5))
  return metrics.map((m) => {
    const full = HISTORY[m.id]!
    const history = full.slice(0, full.length - shift)
    return {
      id: m.id, name: m.name, format: m.format, delta_kind: m.delta_kind, better: m.better, target: m.target,
      value: history.at(-1)!, previous: history.at(-2)!, history: [full[0]! - 100, ...history].slice(-12),
    }
  })
}

export const REGIONS = [
  { label: 'Andina', rows: 4920, on_time: 94.8, days: 2.3, cost: 18400 },
  { label: 'Pacífico', rows: 3110, on_time: 93.1, days: 2.5, cost: 18700 },
  { label: 'Orinoquía', rows: 1240, on_time: 92.6, days: 2.6, cost: 19300 },
  { label: 'Caribe', rows: 3210, on_time: 84.0, days: 3.1, cost: 19500 },
]
export const WAREHOUSES = [
  { label: 'Bogotá', rows: 5210, on_time: 94.6, days: 2.3, cost: 18300 },
  { label: 'Medellín', rows: 2980, on_time: 93.9, days: 2.4, cost: 18600 },
  { label: 'Cali', rows: 1080, on_time: 92.1, days: 2.6, cost: 19000 },
  { label: 'Barranquilla', rows: 3210, on_time: 84.0, days: 3.1, cost: 19500 },
]
export const CHANNELS = [
  { label: 'Mayorista', rows: 6980, on_time: 92.7, days: 2.5, cost: 17900 },
  { label: 'Tiendas', rows: 4120, on_time: 90.8, days: 2.6, cost: 19600 },
  { label: 'Comercio electrónico', rows: 1380, on_time: 87.2, days: 2.9, cost: 21400 },
]

const dataAsOf = (period: string) => (period === '2026-10' ? '2026-10-31T23:59:00-05:00' : `${period}-30T23:59:00-05:00`)

export function overview(period: string): Overview {
  const nov = period === '2026-11'
  const report = state.reports[period]
  return {
    period,
    data_as_of: dataAsOf(period),
    report: report
      ? { status: report.status, generated_at: report.generated_at, trigger: report.trigger, observations: report.observations.length, verified: report.figures.filter((f) => f.matches).length }
      : null,
    next_run_at: state.settings.schedule.enabled ? state.settings.schedule.next_run_at : null,
    metrics: snapshots(period),
    highlight: { metric_id: 'm2', title: 'Entregas a tiempo por región', target: 95, format: 'percent', better: 'higher', rows: REGIONS.map((r) => ({ label: r.label, value: nov ? r.on_time : Math.min(97, r.on_time + 1.8) })) },
  }
}

export const NOVEMBER_TEXT = {
  summary: [
    'Noviembre cerró con 12.480 pedidos despachados, 6,2 % más que octubre y por encima de la meta. El servicio, en cambio, se deterioró: las entregas a tiempo bajaron a 91,4 %, 3,6 puntos bajo la meta del 95 %, y el tiempo promedio de entrega subió a 2,6 días.',
    'La caída se concentra en la región Caribe, con 84,0 % de entregas a tiempo y 21 de los 37 quiebres de stock del mes, casi todos en la bodega de Barranquilla. Las demás regiones se mantienen entre 92,6 % y 94,8 %.',
  ],
  explanations: [
    'Los quiebres de stock en Barranquilla retrasaron los despachos a la región Caribe.',
    'El aumento de pedidos (+6,2 %) llegó sin aumento de capacidad en bodega.',
    'El costo por pedido subió 3,8 % por fletes urgentes para reponer inventario.',
  ],
}

/** Numbers the November calculation supports, written as the analysis writes them. */
export const NOVEMBER_FACTS = ['12.480', '6,2 %', '91,4 %', '3,6', '95 %', '2,6 días', '84,0 %', '21', '37', '92,6 %', '94,8 %', '3,8 %']

/** Text for the months without a written analysis: only what the calculation says. */
function plainText(period: string) {
  const [orders, onTime, days, stockouts] = snapshots(period) as [MetricSnapshot, MetricSnapshot, MetricSnapshot, MetricSnapshot]
  const value = (m: MetricSnapshot) => formatValue(m.value, m.format)
  const change = (m: MetricSnapshot) => formatDelta(m.value, m.previous, m.format, m.delta_kind, m.better)!.text
  const month = periodLabel(period).split(' ')[0]!
  return {
    summary: [
      `${month} cerró con ${value(orders)} pedidos despachados (${change(orders)} frente al mes anterior). Las entregas a tiempo quedaron en ${value(onTime)} y el tiempo promedio de entrega en ${value(days)}.`,
    ],
    explanations: [`Hubo ${value(stockouts)} quiebres de stock en el mes, ${change(stockouts)} frente al anterior.`],
  }
}

const textOf = (period: string) => (period === '2026-11' ? NOVEMBER_TEXT : plainText(period))

const NUMBER = /\d+(?:\.\d{3})*(?:,\d+)?(?:\s?(?:%|días))?/g

function numbersIn(paragraphs: string[]) {
  const seen = new Set<string>()
  for (const text of paragraphs) for (const match of text.matchAll(NUMBER)) seen.add(match[0].replace(/\s+$/, ''))
  return [...seen]
}

export function checkFigures(period: string, paragraphs: string[]) {
  const original = textOf(period)
  const facts = period === '2026-11' ? NOVEMBER_FACTS : numbersIn([...original.summary, ...original.explanations])
  return numbersIn(paragraphs).map((text) => {
    const matches = facts.includes(text)
    return { text, matches, expected: matches ? null : `No aparece en el cálculo de ${periodLabel(period).split(' ')[0]!.toLowerCase()}` }
  })
}

/** The draft as the fake AI writes it. */
export function draftReport(period: string): Report {
  if (period === '2026-11') return novemberReport()
  const text = textOf(period)
  return {
    period, status: 'draft', trigger: 'manual', generated_at: new Date().toISOString(), approved_at: null, data_as_of: dataAsOf(period), ...text,
    figures: checkFigures(period, [...text.summary, ...text.explanations]), observations: [], indicators: snapshots(period), pdf_url: null, web_url: null,
  }
}

const reports = (): Record<string, Report> => {
  const october = draftReport('2026-10')
  return {
    '2026-11': novemberReport(),
    '2026-10': { ...october, status: 'approved', trigger: 'schedule', generated_at: '2026-11-05T06:00:00-05:00', approved_at: '2026-11-05T10:20:00-05:00', pdf_url: reportPdf(october, session.company.name), web_url: '/r/demo-2026-10' },
  }
}

export function novemberReport(): Report {
  return {
    period: '2026-11', status: 'draft', trigger: 'schedule', generated_at: '2026-12-03T06:00:00-05:00', approved_at: null,
    data_as_of: '2026-11-30T23:59:00-05:00', ...NOVEMBER_TEXT,
    figures: checkFigures('2026-11', [...NOVEMBER_TEXT.summary, ...NOVEMBER_TEXT.explanations]),
    observations: [
      'La causa de los quiebres no está en los datos: el texto la presenta como hipótesis. Confírmala antes de aprobar.',
      'El inventario de la bodega Cali llegó con 2 días de retraso; el cálculo usa el corte del 28 nov.',
    ],
    indicators: snapshots('2026-11'), pdf_url: null, web_url: null,
  }
}

export const sources = (): Source[] => [
  { id: 's1', name: 'pedidos.xlsx', kind: 'excel', detail: 'Excel · hoja Pedidos', status: 'ready', error: null, rows: 12480, updated_at: '2026-12-02T09:14:00-05:00', warnings: 0,
    columns: [
      { name: 'id_pedido', type: 'text', sample: 'PD-104823', usage: 'id' },
      { name: 'fecha_despacho', type: 'date', sample: '2026-11-14', usage: 'period_date' },
      { name: 'region', type: 'text', sample: 'Caribe', usage: 'dimension' },
      { name: 'bodega', type: 'text', sample: 'Barranquilla', usage: 'dimension' },
      { name: 'canal', type: 'text', sample: 'Mayorista', usage: 'dimension' },
      { name: 'dias_entrega', type: 'number', sample: '3', usage: 'measure' },
      { name: 'entregado_a_tiempo', type: 'boolean', sample: 'No', usage: 'measure' },
      { name: 'estado', type: 'text', sample: 'Entregado', usage: 'filter' },
    ],
    quality: { read: 12518, duplicates: 38, out_of_period: 0, missing_dimension: 12 } },
  { id: 's2', name: 'Inventario por bodega', kind: 'google_sheets', detail: 'Google Sheets · sincroniza cada día', status: 'ready', error: null, rows: 1860, updated_at: '2026-12-15T05:00:00-05:00', warnings: 0,
    columns: [
      { name: 'fecha', type: 'date', sample: '2026-11-30', usage: 'period_date' },
      { name: 'bodega', type: 'text', sample: 'Cali', usage: 'dimension' },
      { name: 'sku', type: 'text', sample: 'HR-50', usage: 'id' },
      { name: 'quiebre', type: 'boolean', sample: 'Sí', usage: 'filter' },
      { name: 'rotacion', type: 'number', sample: '4,2', usage: 'measure' },
    ],
    quality: { read: 1860, duplicates: 0, out_of_period: 0, missing_dimension: 0 } },
  { id: 's3', name: 'costos_logisticos.csv', kind: 'csv', detail: 'CSV · separado por punto y coma', status: 'ready', error: null, rows: 412, updated_at: '2026-12-02T09:20:00-05:00', warnings: 2,
    columns: [
      { name: 'fecha', type: 'date', sample: '2026-11-03', usage: 'period_date' },
      { name: 'region', type: 'text', sample: 'Andina', usage: 'dimension' },
      { name: 'costo_pedido', type: 'number', sample: '18450', usage: 'measure' },
    ],
    quality: { read: 414, duplicates: 2, out_of_period: 0, missing_dimension: 0 } },
]

/** The fake API does not open the file: any upload ends up with these columns. */
export function finishReading(source: Source) {
  const sample = sources()[0]!
  source.status = 'ready'
  source.columns = sample.columns
  source.rows = sample.rows
  source.quality = sample.quality
}

const questions = (): BankQuestion[] => [
  { id: 'q1', text: '¿Cómo vamos frente a la meta?', metric: 'Todas las métricas · vs. meta', variants: ['¿estamos cumpliendo?', '¿qué está bajo la meta?'], status: 'approved' },
  { id: 'q2', text: '¿Qué región tiene el menor % de entregas a tiempo?', metric: 'Entregas a tiempo · por región', variants: ['¿en qué parte del país estamos fallando con las entregas?', '¿dónde llegamos tarde?'], status: 'approved' },
  { id: 'q3', text: '¿Cuántos pedidos despachamos este mes?', metric: 'Pedidos despachados', variants: ['¿cuánto despachamos?', '¿cuántos pedidos salieron?'], status: 'approved' },
  { id: 'q4', text: '¿Cuál es el tiempo promedio de entrega por canal?', metric: 'Tiempo promedio de entrega · por canal', variants: ['¿cuánto se demoran las entregas por canal?'], status: 'approved' },
  { id: 'q5', text: '¿Qué bodega tuvo más quiebres de stock este mes?', metric: 'Quiebres de stock · por bodega', variants: ['¿dónde nos quedamos sin inventario?', '¿qué bodega se quedó sin producto?'], status: 'suggested' },
  { id: 'q6', text: '¿Cómo cambió el costo por pedido frente al año pasado?', metric: 'Costo logístico por pedido · vs. mismo mes año anterior', variants: ['¿estamos gastando más en fletes que el año pasado?'], status: 'suggested' },
]

const settings = (): Settings => ({
  schedule: { enabled: true, business_day: 3, time: '06:00', next_run_at: '2027-01-06T06:00:00-05:00' },
  bi: { url: 'https://api.corte.example/api/v1/datasets/demo-7f3a9c2e41b8.csv', last_read_at: '2026-12-15T07:12:00-05:00', rows: 1284 },
  retention_months: 25,
  stored: { months: 24, megabytes: 31 },
  usage: { month: '2026-12', cost_usd: 1.2, budget_usd: 10, analyses: 1, questions: 46, suggestions: 12 },
})

// September has data but no report, to show how one is generated by hand.
const periods = () => ['2026-11', '2026-10', '2026-09']

/** Mutable state of the fake API; reset between tests. */
export const state = {
  periods: periods(),
  reports: reports(),
  metrics: structuredClone(metrics),
  sources: sources(),
  questions: questions(),
  settings: settings(),
  loggedIn: false,
}

export function resetState() {
  state.periods = periods()
  state.reports = reports()
  state.metrics = structuredClone(metrics)
  state.sources = sources()
  state.questions = questions()
  state.settings = settings()
  state.loggedIn = false
}
