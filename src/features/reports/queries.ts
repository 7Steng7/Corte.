import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const useReport = (period: string | undefined) =>
  useQuery({ queryKey: ['report', period], queryFn: () => api.getReport(period!), enabled: Boolean(period) })

function useReportMutation<T>(fn: (period: string, input: T) => Promise<api.Report>, period: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: T) => fn(period, input),
    onSuccess: (report) => {
      queryClient.setQueryData(['report', period], report)
      void queryClient.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}

export const useUpdateText = (period: string) => useReportMutation(api.updateText, period)
export const useApprove = (period: string) => useReportMutation((p) => api.approveReport(p), period)
export const useGenerate = (period: string) => useReportMutation((p) => api.generateReport(p), period)
export const useRegenerate = (period: string) => useReportMutation((p) => api.regenerateReport(p), period)
