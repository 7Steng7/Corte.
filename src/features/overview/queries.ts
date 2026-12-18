import { useQuery } from '@tanstack/react-query'
import * as api from './api'

export const usePeriods = () =>
  useQuery({
    queryKey: ['periods'],
    queryFn: api.listPeriods,
    // A new company has no months until its first file is read, so an empty list is always asked again.
    staleTime: (query) => (query.state.data?.length ? 30_000 : 0),
  })

export const useOverview = (period: string | undefined) =>
  useQuery({ queryKey: ['overview', period], queryFn: () => api.getOverview(period!), enabled: Boolean(period) })
