import { useState } from 'react'
import { useSession } from '@/features/auth/authContext'
import { LogoutButton } from '@/features/auth/LogoutButton'
import { dateTime, formatValue } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Card, Loading, PageHeader } from '@/shared/ui/Page'
import { inputClass } from '@/shared/ui/TextField'
import { useRotateBiLink, useSettings, useUpdateSettings } from './queries'

const usd = (v: number) => `USD ${new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)}`

const megabytes = (v: number) => (v < 0.1 ? 'menos de 0,1 MB' : `${new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(v)} MB`)

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="num text-right">{value}</span>
    </div>
  )
}

export function SettingsPage() {
  const settings = useSettings()
  const update = useUpdateSettings()
  const rotate = useRotateBiLink()
  const { user, company } = useSession()
  const [copied, setCopied] = useState(false)
  const [confirmRotate, setConfirmRotate] = useState(false)
  // Keeping fewer months deletes data, so it is confirmed first.
  const [fewerMonths, setFewerMonths] = useState<number>()

  if (settings.isPending) return <Loading />
  if (settings.isError) return <ErrorNotice error={settings.error} onRetry={() => void settings.refetch()} />
  const s = settings.data

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(s.bi.url)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow={`${company.name} · ${user.email}`} title="Ajustes" />
      {(update.isError || rotate.isError) && <ErrorNotice error={update.error ?? rotate.error} />}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <Card title="Programación del reporte">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p id="auto-label" className="font-semibold">Reporte automático</p>
                <p className="text-sm text-muted">Se genera solo y queda como borrador para que lo revises.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={s.schedule.enabled}
                aria-labelledby="auto-label"
                disabled={update.isPending}
                onClick={() => update.mutate({ schedule: { enabled: !s.schedule.enabled } })}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${s.schedule.enabled ? 'bg-accent' : 'bg-field-line'}`}
              >
                <span className={`absolute top-1 size-5 rounded-full bg-canvas transition-all ${s.schedule.enabled ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="day" className="mb-1.5 block text-sm font-semibold">Día</label>
                <select id="day" value={s.schedule.business_day} disabled={!s.schedule.enabled} onChange={(e) => update.mutate({ schedule: { business_day: Number(e.target.value) } })} className={inputClass}>
                  {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>{d}.º día hábil del mes</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="time" className="mb-1.5 block text-sm font-semibold">Hora</label>
                <select id="time" value={s.schedule.time} disabled={!s.schedule.enabled} onChange={(e) => update.mutate({ schedule: { time: e.target.value } })} className={inputClass}>
                  {['05:00', '06:00', '07:00', '08:00'].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <p className="rounded-lg bg-canvas p-3 text-sm leading-relaxed text-muted">
              Un solo reporte por mes. Si el reporte de un mes ya existe, el automático no crea otro; generarlo a mano reemplaza el borrador y nunca un reporte aprobado.
            </p>
            <p className="text-sm text-muted">{s.schedule.next_run_at ? `Próximo: ${dateTime(s.schedule.next_run_at)}` : 'El reporte automático está desactivado.'}</p>
          </div>
        </Card>

        <Card title="Conexión con tu BI">
          <div className="space-y-3.5">
            <p className="text-sm text-muted">Las cifras de los reportes aprobados, en un enlace que tu BI lee y actualiza solo.</p>
            <div className="flex gap-2">
              <label htmlFor="bi-url" className="sr-only">Enlace de datos</label>
              <input id="bi-url" readOnly value={s.bi.url} className={`${inputClass} num min-w-0`} onFocus={(e) => e.target.select()} />
              <Button onClick={() => void copy()}>{copied ? 'Copiado' : 'Copiar'}</Button>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-line p-3">
                <p className="text-sm font-semibold">Power BI</p>
                <p className="text-sm text-muted">Obtener datos › Web › pega el enlace</p>
              </div>
              <div className="rounded-lg border border-line p-3">
                <p className="text-sm font-semibold">Looker Studio</p>
                <p className="text-sm text-muted">Conector de archivo por URL › pega el enlace</p>
              </div>
            </div>
            <Row label="Última lectura" value={s.bi.last_read_at ? dateTime(s.bi.last_read_at) : 'Todavía no'} />
            <Row label="Filas publicadas" value={formatValue(s.bi.rows, 'integer')} />
            {confirmRotate ? (
              <div role="alertdialog" aria-label="Regenerar enlace" className="space-y-2 rounded-lg border border-line bg-raised p-3 text-sm">
                <p>El enlace actual deja de funcionar y tendrás que pegar el nuevo en tu BI. ¿Continuar?</p>
                <div className="flex gap-2">
                  <Button onClick={() => { setConfirmRotate(false); setCopied(false); rotate.mutate(undefined) }}>Regenerar</Button>
                  <Button variant="subtle" onClick={() => setConfirmRotate(false)}>Cancelar</Button>
                </div>
              </div>
            ) : (
              <p className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                Si el enlace se filtra, genera uno nuevo.
                <button type="button" onClick={() => setConfirmRotate(true)} className="text-bad underline">Regenerar enlace</button>
              </p>
            )}
          </div>
        </Card>

        <Card title="Datos y retención">
          <div className="space-y-3.5">
            <div>
              <label htmlFor="ret" className="mb-1.5 block text-sm font-semibold">Conservar los datos subidos</label>
              <select id="ret" value={fewerMonths ?? s.retention_months} onChange={(e) => {
                const months = Number(e.target.value)
                if (months < s.retention_months) return setFewerMonths(months)
                setFewerMonths(undefined)
                if (months !== s.retention_months) update.mutate({ retention_months: months })
              }} className={inputClass}>
                {[13, 25, 37].map((m) => <option key={m} value={m}>{m} meses{m === 25 ? ' (predeterminado)' : ''}</option>)}
              </select>
            </div>
            {fewerMonths !== undefined && (
              <div role="alertdialog" aria-label="Conservar menos datos" className="space-y-2 rounded-lg border border-line bg-raised p-3 text-sm">
                <p>Los datos de hace más de {fewerMonths} meses se borran a partir de mañana y no se pueden recuperar. ¿Continuar?</p>
                <div className="flex gap-2">
                  <Button onClick={() => { update.mutate({ retention_months: fewerMonths }); setFewerMonths(undefined) }}>Conservar {fewerMonths} meses</Button>
                  <Button variant="subtle" onClick={() => setFewerMonths(undefined)}>Cancelar</Button>
                </div>
              </div>
            )}
            <p className="text-sm text-muted">Los reportes aprobados se conservan aparte, aunque se borren los datos con los que se calcularon.</p>
            <Row label="Datos guardados" value={`${s.stored.months} ${s.stored.months === 1 ? 'mes' : 'meses'} · ${megabytes(s.stored.megabytes)}`} />
          </div>
        </Card>

        <Card title="Consumo de IA">
          <div className="space-y-3">
            <Row label="Gasto del mes" value={usd(s.usage.cost_usd)} />
            <Row label="Tope del mes (lo define la plataforma)" value={usd(s.usage.budget_usd)} />
            <div role="img" aria-label={`${Math.round((s.usage.cost_usd / s.usage.budget_usd) * 100)} % del tope usado`} className="h-2 rounded bg-canvas">
              <div className="h-full rounded bg-accent" style={{ width: `${Math.min(100, (s.usage.cost_usd / s.usage.budget_usd) * 100)}%` }} />
            </div>
            <Row label="Análisis de reporte" value={String(s.usage.analyses)} />
            <Row label="Preguntas respondidas" value={String(s.usage.questions)} />
            <Row label="Preguntas sugeridas" value={String(s.usage.suggestions)} />
          </div>
        </Card>
      </div>
      <LogoutButton />
    </div>
  )
}
