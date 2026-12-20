import { request } from '@/shared/api/client'

export type ColumnType = 'text' | 'number' | 'date' | 'boolean'
export type ColumnUsage = 'id' | 'period_date' | 'dimension' | 'measure' | 'filter' | 'ignore'

export interface Column {
  name: string
  type: ColumnType
  sample: string
  usage: ColumnUsage
}

export interface Source {
  id: string
  name: string
  kind: 'excel' | 'csv' | 'google_sheets'
  detail: string
  /** Files are read in the background; `error` says why one failed. */
  status: 'reading' | 'ready' | 'failed'
  error: string | null
  rows: number
  updated_at: string
  warnings: number
  columns: Column[]
  quality: { read: number; duplicates: number; out_of_period: number; missing_dimension: number }
}

export const listSources = () => request<Source[]>('/sources')
export const uploadSource = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return request<Source>('/sources', { method: 'POST', form })
}
export const updateColumns = (id: string, columns: Pick<Column, 'name' | 'usage'>[]) =>
  request<Source>(`/sources/${id}/columns`, { method: 'PATCH', body: { columns } })
