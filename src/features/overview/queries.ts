import { useQuery } from '@tanstack/react-query'
import * as api from './api'

export const usePeriods = () => useQuery({ queryKey: ['periods'], queryFn: api.listPeriods })

export const useOverview = (period: string | undefined) =>
  useQuery({ queryKey: ['overview', period], queryFn: () => api.getOverview(period!), enabled: Boolean(period) })
