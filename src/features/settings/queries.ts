import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: api.getSettings })

function useSettingsMutation<T>(fn: (input: T) => Promise<api.Settings>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (settings) => {
      queryClient.setQueryData(['settings'], settings)
      void queryClient.invalidateQueries({ queryKey: ['overview'] })
    },
  })
}

export const useUpdateSettings = () => useSettingsMutation(api.updateSettings)
export const useRotateBiLink = () => useSettingsMutation(() => api.rotateBiLink())
