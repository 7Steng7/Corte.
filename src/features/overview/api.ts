import { request } from '@/shared/api/client'
import type { DeltaKind, MetricFormat } from '@/shared/lib/format'
import type { ReportStatus } from '@/features/reports/api'

export interface MetricSnapshot {
  id: string
  name: string
  format: MetricFormat
  delta_kind: DeltaKind
  better: 'higher' | 'lower'
  value: number
  previous: number
  target: number | null
  /** Last 12 months, oldest first; the last one is this period. */
  history: number[]
}

export interface Overview {
  period: string
  data_as_of: string
  report: { status: ReportStatus; generated_at: string; trigger: 'schedule' | 'manual'; observations: number; verified: number } | null
  next_run_at: string | null
  metrics: MetricSnapshot[]
  /** The breakdown the business watches most, e.g. on-time deliveries by region. */
  highlight: { metric_id: string; title: string; target: number | null; format: MetricFormat; better: 'higher' | 'lower'; rows: { label: string; value: number }[] } | null
}

export const listPeriods = () => request<string[]>('/periods')
export const getOverview = (period: string) => request<Overview>(`/overview/${period}`)
