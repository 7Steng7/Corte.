import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import * as api from './api'

const isReading = (sources?: api.Source[]) => sources?.some((s) => s.status === 'reading') ?? false

/** New data or another date column change the months and every number in them. */
function refreshMonths(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ['periods'] })
  void queryClient.invalidateQueries({ queryKey: ['overview'] })
}

export function useSources() {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: ['sources'],
    queryFn: async () => {
      const wasReading = isReading(queryClient.getQueryData(['sources']))
      const sources = await api.listSources()
      if (wasReading && !isReading(sources)) refreshMonths(queryClient)
      return sources
    },
    // The API reads an uploaded file in the background; its columns arrive when it finishes.
    refetchInterval: (query) => (isReading(query.state.data) ? 2_000 : false),
  })
}

export function useUpload() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.uploadSource,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['sources'] }),
  })
}

export function useUpdateColumns() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, columns }: { id: string; columns: Pick<api.Column, 'name' | 'usage'>[] }) => api.updateColumns(id, columns),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sources'] })
      refreshMonths(queryClient)
    },
  })
}
