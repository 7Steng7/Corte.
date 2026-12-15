import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const useMetrics = () => useQuery({ queryKey: ['metrics'], queryFn: api.listMetrics })

export const usePreview = (definition: api.MetricDefinition | null) =>
  useQuery({
    queryKey: ['metric-preview', definition],
    queryFn: () => api.previewMetric(definition!),
    enabled: definition !== null && Boolean(definition.source_id),
    placeholderData: keepPreviousData,
  })

export function useSaveMetric() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, definition }: { id: string | null; definition: api.MetricDefinition }) =>
      id ? api.updateMetric(id, definition) : api.createMetric(definition),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['metrics'] })
      void queryClient.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}
