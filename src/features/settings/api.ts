import { request } from '@/shared/api/client'

export interface Settings {
  schedule: { enabled: boolean; business_day: number; time: string; next_run_at: string | null }
  bi: { url: string; last_read_at: string | null; rows: number }
  retention_months: number
  stored: { months: number; megabytes: number }
  usage: { month: string; cost_usd: number; budget_usd: number; analyses: number; questions: number; suggestions: number }
}

export type SettingsPatch = Partial<{ schedule: Partial<Pick<Settings['schedule'], 'enabled' | 'business_day' | 'time'>>; retention_months: number }>

export const getSettings = () => request<Settings>('/settings')
export const updateSettings = (patch: SettingsPatch) => request<Settings>('/settings', { method: 'PATCH', body: patch })
/** The old link stops working right away. */
export const rotateBiLink = () => request<Settings>('/settings/bi/rotate', { method: 'POST' })
