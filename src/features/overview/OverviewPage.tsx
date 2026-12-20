import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { dateOnly, dateTime, formatValue, meetsTarget, periodLabel } from '@/shared/lib/format'
import { useQuestions } from '@/features/questions/queries'
import { FirstUpload } from '@/features/sources/FirstUpload'
import { BarList } from '@/shared/ui/charts'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { QuestionsIcon, ReportIcon } from '@/shared/ui/icons'
import { Card, Loading, PageHeader } from '@/shared/ui/Page'
import { inputClass } from '@/shared/ui/TextField'
import { MetricCard } from './MetricCard'
import { useOverview, usePeriods } from './queries'

/** Percentages sit close together, so their scale is cut; it starts lower when a value needs it. */
const scaleStart = (values: number[]) => Math.max(0, Math.min(70, Math.floor(Math.min(...values) / 10) * 10))

export function OverviewPage() {
  const periods = usePeriods()
  const [picked, setPicked] = useState<string>()
  const period = picked ?? periods.data?.[0]
  const overview = useOverview(period)
  const questions = useQuestions()
  const navigate = useNavigate()

  const ask = (text: string) => navigate(`/preguntas?q=${encodeURIComponent(text)}`)
  const handleAsk = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = String(new FormData(event.currentTarget).get('q')).trim()
    if (text) ask(text)
  }

  if (periods.isError) return <ErrorNotice error={periods.error} onRetry={() => void periods.refetch()} />
  if (periods.data?.length === 0) return <FirstUpload title="Inicio" />
  if (!period || overview.isPending) return <Loading />
  if (overview.isError) return <ErrorNotice error={overview.error} onRetry={() => void overview.refetch()} />

  const data = overview.data
  const report = data.report
  const highlight = data.highlight
  const from = highlight?.format === 'percent' ? scaleStart(highlight.rows.map((r) => r.value)) : 0
  const suggestions = questions.data?.filter((q) => q.status === 'approved').slice(0, 2) ?? []

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Datos al ${dateOnly(data.data_as_of)}`}
        title={periodLabel(period)}
        actions={
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only">Periodo</span>
            <select value={period} onChange={(e) => setPicked(e.target.value)} className={`${inputClass} w-auto`}>
              {periods.data?.map((p) => (
                <option key={p} value={p}>
                  {periodLabel(p)}
                </option>
              ))}
            </select>
          </label>
        }
      />

      {report && (
        <section aria-label="Estado del reporte" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-banner p-4 md:px-6 md:py-5">
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="hidden size-11 items-center justify-center rounded-lg bg-accent-soft text-accent-text sm:flex">
              <ReportIcon size={22} />
            </span>
            <div>
              <h2 className="text-base font-semibold md:text-lg">
                {report.status === 'draft'
                  ? `El reporte de ${periodLabel(period).split(' ')[0]!.toLowerCase()} está listo para revisar`
                  : `El reporte de ${periodLabel(period).split(' ')[0]!.toLowerCase()} está aprobado`}
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                {report.trigger === 'schedule' ? 'Generado automáticamente' : 'Generado a mano'} el {dateTime(report.generated_at)}
                {report.status === 'draft' && ` · ${report.observations} ${report.observations === 1 ? 'observación' : 'observaciones'}`} · {report.verified} cifras verificadas
              </p>
            </div>
          </div>
          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            {data.next_run_at && <span className="text-sm text-muted">Próximo automático: {dateOnly(data.next_run_at)}</span>}
            <Link to={`/reporte/${period}`} className="flex min-h-11 w-full items-center justify-center rounded-lg bg-ink px-4 text-sm font-semibold text-canvas hover:bg-white sm:w-auto">
              {report.status === 'draft' ? 'Revisar reporte' : 'Ver reporte'}
            </Link>
          </div>
        </section>
      )}

      {!report && (
        <section aria-label="Estado del reporte" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-banner p-4 md:px-6 md:py-5">
          <div>
            <h2 className="text-base font-semibold md:text-lg">Este mes todavía no tiene reporte</h2>
            {data.next_run_at && <p className="mt-0.5 text-sm text-muted">Próximo automático: {dateOnly(data.next_run_at)}</p>}
          </div>
          <Link to={`/reporte/${period}`} className="flex min-h-11 w-full items-center justify-center rounded-lg bg-ink px-4 text-sm font-semibold text-canvas hover:bg-white sm:w-auto">
            Generar reporte
          </Link>
        </section>
      )}

      {data.metrics.length === 0 && (
        <Card title="Crea tu primera métrica">
          <p className="max-w-prose text-sm leading-relaxed text-muted">
            Los datos del mes ya están. Falta decir qué quieres medir: con eso Corte calcula los indicadores y puede generar el reporte.
          </p>
          <Link to="/metricas" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent">
            Crear métrica
          </Link>
        </Card>
      )}

      <section aria-label="Métricas del mes" className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 lg:gap-3.5">
        {data.metrics.map((m) => (
          <MetricCard key={m.id} metric={m} />
        ))}
      </section>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[3fr_2fr]">
        {highlight && (
          <Card title={highlight.title} actions={<span className="text-xs text-muted">{[highlight.target !== null && 'Línea = meta', from > 0 && `escala desde ${from} %`].filter(Boolean).join(' · ')}</span>}>
            <BarList
              rows={highlight.rows}
              format={(v) => formatValue(v, highlight.format)}
              highlight={(r) => !meetsTarget(r.value, highlight.target, highlight.better, highlight.format) && r.value === Math.min(...highlight.rows.map((x) => x.value))}
              target={highlight.target}
              from={from}
              to={highlight.format === 'percent' ? 100 : undefined}
            />
          </Card>
        )}
        <Card title="Pregúntale a tus datos">
          <form onSubmit={handleAsk} className="flex gap-2">
            <label htmlFor="overview-ask" className="sr-only">
              Pregunta
            </label>
            <input id="overview-ask" name="q" placeholder="Escribe tu pregunta como la dirías" className={inputClass} />
            <button type="submit" aria-label="Preguntar" className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent">
              <QuestionsIcon />
            </button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.map((q) => (
              <button key={q.id} type="button" onClick={() => ask(q.text)} className="rounded-full bg-accent-soft px-3 py-1.5 text-sm text-accent-text">
                {q.text}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">Responde con las métricas definidas por tu empresa.</p>
        </Card>
      </div>
    </div>
  )
}
