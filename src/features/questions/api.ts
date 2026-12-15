import { request } from '@/shared/api/client'
import type { MetricFormat } from '@/shared/lib/format'

export interface BankQuestion {
  id: string
  text: string
  metric: string
  /** Other ways people ask it; the AI uses them to understand the wording. */
  variants: string[]
  status: 'approved' | 'suggested'
}

export type Answer =
  | {
      kind: 'answer'
      understood_as: { id: string; text: string }
      period: string
      text: string
      format: MetricFormat
      highlight: string | null
      rows: { label: string; value: number }[]
    }
  | { kind: 'no_metric'; text: string }

export const listQuestions = () => request<BankQuestion[]>('/questions')
export const ask = (text: string) => request<Answer>('/questions/ask', { method: 'POST', body: { text } })
export const approveQuestion = (id: string) => request<BankQuestion>(`/questions/${id}/approve`, { method: 'POST' })
export const dismissQuestion = (id: string) => request<void>(`/questions/${id}`, { method: 'DELETE' })
