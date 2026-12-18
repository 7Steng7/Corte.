import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const useSources = () =>
  useQuery({
    queryKey: ['sources'],
    queryFn: api.listSources,
    // The API reads an uploaded file in the background; its columns arrive when it finishes.
    refetchInterval: (query) => (query.state.data?.some((s) => s.columns.length === 0) ? 2_000 : false),
  })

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
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['sources'] }),
  })
}
