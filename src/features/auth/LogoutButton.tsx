import { useMutation } from '@tanstack/react-query'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { useAuth } from './authContext'

/** When closing the session fails it is still open, so the person has to know. */
export function LogoutButton() {
  const { logout } = useAuth()
  const mutation = useMutation({ mutationFn: logout })
  return (
    <div className="space-y-3">
      {mutation.isError && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">No se cerró la sesión: sigue abierta en este equipo.</p>
          <ErrorNotice error={mutation.error} />
        </div>
      )}
      <Button variant="subtle" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
        {mutation.isPending ? 'Cerrando…' : 'Cerrar sesión'}
      </Button>
    </div>
  )
}
