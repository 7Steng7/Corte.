import { Link } from 'react-router'
import { Button } from '@/shared/ui/Button'

/** Shown when a screen breaks, instead of the router's technical page. */
export function ErrorPage() {
  return (
    <div role="alert" className="mx-auto max-w-md space-y-4 p-8 text-center">
      <h1 className="text-2xl font-bold tracking-tight">Algo falló en esta pantalla</h1>
      <p className="text-muted">Tus datos no se perdieron. Recarga la página; si vuelve a pasar, entra desde el inicio.</p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Button onClick={() => window.location.reload()}>Recargar</Button>
        <Link to="/" className="text-sm font-semibold text-accent-text underline">Ir al inicio</Link>
      </div>
    </div>
  )
}
