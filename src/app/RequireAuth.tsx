import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '@/features/auth/authContext'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'

export function RequireAuth() {
  const { state, retry } = useAuth()
  const location = useLocation()

  switch (state.status) {
    case 'loading':
      return (
        <p role="status" className="p-8 text-muted">
          Cargando…
        </p>
      )
    case 'unavailable':
      return (
        <div className="mx-auto max-w-md p-8">
          <ErrorNotice error={state.error} onRetry={retry} />
        </div>
      )
    case 'anonymous':
      return <Navigate to="/login" replace state={{ from: location.pathname }} />
    case 'authenticated':
      return <Outlet />
  }
}
