import { authRequest, request } from '@/shared/api/client'
import type { MetricSnapshot } from '@/features/overview/api'

export type ReportStatus = 'draft' | 'approved'

/** A number written in the analysis and whether it matches the calculation. */
export interface Figure {
  text: string
  matches: boolean
  /** What the data says, when it does not match. */
  expected: string | null
}

export interface Report {
  period: string
  status: ReportStatus
  trigger: 'schedule' | 'manual'
  generated_at: string
  approved_at: string | null
  data_as_of: string
  summary: string[]
  explanations: string[]
  figures: Figure[]
  observations: string[]
  indicators: MetricSnapshot[]
  pdf_url: string | null
  /** Address in this panel that opens the approved report without a session. */
  web_url: string | null
}

/** What anyone with the link of an approved report can see. */
export interface PublicReport extends Pick<Report, 'period' | 'data_as_of' | 'generated_at' | 'summary' | 'explanations' | 'indicators'> {
  company: string
  pdf_url: string
}

export const getReport = (period: string) => request<Report>(`/reports/${period}`)
/** The API checks every number again and answers with the new figures. */
export const updateText = (period: string, text: { summary: string[]; explanations: string[] }) =>
  request<Report>(`/reports/${period}`, { method: 'PATCH', body: text })
/** 409 when a figure does not match the data. */
export const approveReport = (period: string) => request<Report>(`/reports/${period}/approve`, { method: 'POST' })
/** Creates the report of a month that has data but no report yet; 409 when it already has one. */
export const generateReport = (period: string) => request<Report>(`/reports/${period}`, { method: 'POST' })
/** Replaces a draft; an approved report is never replaced (409). */
export const regenerateReport = (period: string) => request<Report>(`/reports/${period}/regenerate`, { method: 'POST' })
export const getPublicReport = (token: string) => authRequest<PublicReport>(`/public/reports/${encodeURIComponent(token)}`)
