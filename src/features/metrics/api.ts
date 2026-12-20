import { request } from '@/shared/api/client'
import type { DeltaKind, MetricFormat } from '@/shared/lib/format'

export type Operation = 'sum' | 'avg' | 'count' | 'percent'
export type FilterOp = 'eq' | 'neq'

export interface Filter {
  column: string
  op: FilterOp
  value: string
}

/** What the visual editor builds. The API turns it into a query; the panel never writes SQL. */
export interface MetricDefinition {
  name: string
  source_id: string
  operation: Operation
  /** Column summed or averaged. Not used by count. */
  column: string | null
  /** For percent: the rows that count as "yes". */
  condition: Filter | null
  filters: Filter[]
  dimensions: string[]
  target: number | null
  better: 'higher' | 'lower'
  format: MetricFormat
  delta_kind: DeltaKind
}

export interface Metric extends MetricDefinition {
  id: string
}

export interface BreakdownRow {
  label: string
  rows: number
  value: number | null
}

export interface Preview {
  period: string
  value: number | null
  previous: number | null
  rows: number
  breakdown: BreakdownRow[]
  /** Read-only, for people who want to see what runs. */
  query: string
}

export const listMetrics = () => request<Metric[]>('/metrics')
export const createMetric = (definition: MetricDefinition) =>
  request<Metric>('/metrics', { method: 'POST', body: definition })
export const updateMetric = (id: string, definition: MetricDefinition) =>
  request<Metric>(`/metrics/${id}`, { method: 'PATCH', body: definition })
export const previewMetric = (definition: MetricDefinition) =>
  request<Preview>('/metrics/preview', { method: 'POST', body: definition })
