import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const useSources = () => useQuery({ queryKey: ['sources'], queryFn: api.listSources })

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
