import { useMutation } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ApiError } from '@/shared/api/client'
import { DEMO, DEMO_EMAIL, DEMO_PASSWORD } from '@/shared/demo'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { CheckIcon } from '@/shared/ui/icons'
import { Logo } from '@/shared/ui/Logo'
import { TextField } from '@/shared/ui/TextField'
import { useAuth } from './authContext'

export function LoginPage() {
  const { state, login } = useAuth()
  const location = useLocation()
  const mutation = useMutation({
    mutationFn: (form: { email: string; password: string }) => login(form.email, form.password),
  })

  if (state.status === 'authenticated') {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from ?? '/'} replace />
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending) return
    const form = new FormData(event.currentTarget)
    mutation.mutate({ email: String(form.get('email')).trim(), password: String(form.get('password')) })
  }

  const badCredentials = mutation.error instanceof ApiError && mutation.error.status === 401

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col justify-center gap-10 px-6 py-10 sm:px-12 lg:px-16">
        <Logo />
        <div className="max-w-lg">
          <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-[44px]">
            El reporte del mes, listo antes de que lo pidan.
          </h1>
          <p className="mt-4 text-base text-muted sm:text-lg">
            Conecta tus archivos, define tus métricas una vez y recibe cada mes el reporte calculado,
            explicado y verificado, con los mismos datos que ve tu BI.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="w-full max-w-[400px] space-y-4">
          <TextField label="Correo" name="email" type="email" autoComplete="username" defaultValue={DEMO ? DEMO_EMAIL : undefined} placeholder="tu@empresa.com" required />
          <TextField label="Contraseña" name="password" type="password" autoComplete="current-password" defaultValue={DEMO ? DEMO_PASSWORD : undefined} required />
          {DEMO && <p className="text-sm text-muted">Es una demo con datos de ejemplo: los datos de acceso ya están puestos.</p>}
          {badCredentials && (
            <p role="alert" className="text-sm text-bad">
              El correo o la contraseña no son correctos.
            </p>
          )}
          {mutation.isError && !badCredentials && <ErrorNotice error={mutation.error} />}
          <Button type="submit" className="w-full" disabled={mutation.isPending}>
            {mutation.isPending ? 'Entrando…' : 'Entrar'}
          </Button>
        </form>
      </main>

      <aside aria-hidden="true" className="hidden items-center justify-center bg-pill p-12 lg:flex">
        <div className="w-full max-w-[460px] space-y-4 rounded-xl border border-line bg-surface p-6 shadow-2xl shadow-black/40">
          <div className="flex items-baseline justify-between">
            <strong>Reporte de operaciones · noviembre 2026</strong>
            <span className="text-xs text-muted">Borrador</span>
          </div>
          <p className="text-sm leading-relaxed text-soft">
            Las entregas a tiempo bajaron a <mark className="num rounded bg-accent-soft px-1 text-ink">91,4 %</mark>, 3,6
            puntos bajo la meta. La caída se concentra en la región Caribe, donde hubo{' '}
            <mark className="num rounded bg-accent-soft px-1 text-ink">21 de los 37</mark> quiebres de stock.
          </p>
          <p className="flex items-center gap-1.5 text-xs text-good">
            <CheckIcon size={14} />
            Cada cifra del texto coincide con los datos
          </p>
        </div>
      </aside>
    </div>
  )
}
