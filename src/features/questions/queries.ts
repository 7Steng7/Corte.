import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from './api'

export const useQuestions = () => useQuery({ queryKey: ['questions'], queryFn: api.listQuestions })
export const useAsk = () => useMutation({ mutationFn: api.ask })

export function useReview() {
  const queryClient = useQueryClient()
  const done = () => void queryClient.invalidateQueries({ queryKey: ['questions'] })
  return {
    approve: useMutation({ mutationFn: api.approveQuestion, onSuccess: done }),
    dismiss: useMutation({ mutationFn: api.dismissQuestion, onSuccess: done }),
  }
}
