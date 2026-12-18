import { useState } from 'react'
import { useParams } from 'react-router'
import { useSession } from '@/features/auth/authContext'
import { usePeriods } from '@/features/overview/queries'
import { FirstUpload } from '@/features/sources/FirstUpload'
import { dateOnly, dateTime, formatDelta, formatValue, meetsTarget, periodLabel } from '@/shared/lib/format'
import { ApiError } from '@/shared/api/client'
import { Button } from '@/shared/ui/Button'
import { DeltaText } from '@/shared/ui/charts'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { CheckIcon } from '@/shared/ui/icons'
import { Card, cellClass, Loading, PageHeader, Pill, tableClass, theadClass } from '@/shared/ui/Page'
import { inputClass } from '@/shared/ui/TextField'
import type { Figure, Report } from './api'
import { splitFigures } from './figures'
import { useApprove, useGenerate, useRegenerate, useReport, useUpdateText } from './queries'

function Paragraph({ text, figures }: { text: string; figures: Figure[] }) {
  return (
    <>
      {splitFigures(text, figures).map((piece, i) =>
        'figure' in piece ? (
          <mark
            key={i}
            title={piece.figure?.matches ? 'Coincide con los datos' : (piece.figure?.expected ?? 'No coincide con los datos')}
            className={`num rounded px-1 text-[0.95em] whitespace-nowrap ${piece.figure?.matches === false ? 'bg-bad-soft text-bad ring-1 ring-bad' : 'bg-accent-soft text-ink'}`}
          >
            {piece.text}
          </mark>
        ) : (
          <span key={i}>{piece.text}</span>
        ),
      )}
    </>
  )
}

function Editor({ report, onDone }: { report: Report; onDone: () => void }) {
  const [summary, setSummary] = useState(report.summary.join('\n\n'))
  const [explanations, setExplanations] = useState(report.explanations.join('\n'))
  const save = useUpdateText(report.period)
  const split = (value: string, sep: RegExp) => value.split(sep).map((p) => p.trim()).filter(Boolean)
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate({ summary: split(summary, /\n\s*\n/), explanations: split(explanations, /\n/) }, { onSuccess: onDone })
      }}
    >
      <div>
        <label htmlFor="ed-summary" className="mb-1.5 block text-sm font-semibold">
          Resumen ejecutivo <span className="font-normal text-muted">(un párrafo por bloque)</span>
        </label>
        <textarea id="ed-summary" rows={9} value={summary} onChange={(e) => setSummary(e.target.value)} className={`${inputClass} leading-relaxed`} />
      </div>
      <div>
        <label htmlFor="ed-expl" className="mb-1.5 block text-sm font-semibold">
          Qué explica la variación <span className="font-normal text-muted">(una línea por punto)</span>
        </label>
        <textarea id="ed-expl" rows={4} value={explanations} onChange={(e) => setExplanations(e.target.value)} className={`${inputClass} leading-relaxed`} />
      </div>
      {save.isError && <ErrorNotice error={save.error} />}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Verificando cifras…' : 'Guardar y verificar'}
        </Button>
        <Button variant="subtle" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

/** A month with data whose report has not been generated, by hand or by the schedule. */
function MissingReport({ period }: { period: string }) {
  const generate = useGenerate(period)
  return (
    <div className="space-y-5">
      <PageHeader title={`Reporte de ${periodLabel(period).toLowerCase()}`} />
      <Card title="Este mes todavía no tiene reporte">
        <p className="max-w-prose text-sm leading-relaxed text-muted">
          Corte calcula las métricas, redacta el análisis y verifica cada cifra. Queda como borrador para que lo revises.
        </p>
        <Button className="my-4" disabled={generate.isPending} onClick={() => generate.mutate(undefined)}>
          {generate.isPending ? 'Generando…' : 'Generar reporte'}
        </Button>
        {generate.isError && <ErrorNotice error={generate.error} />}
      </Card>
    </div>
  )
}

export function ReportPage() {
  const params = useParams()
  const { company } = useSession()
  const periods = usePeriods()
  const period = params.period ?? periods.data?.[0]
  const report = useReport(period)
  const approve = useApprove(period ?? '')
  const regenerate = useRegenerate(period ?? '')
  const [editing, setEditing] = useState(false)
  const [allFigures, setAllFigures] = useState(false)
  const [confirmRegenerate, setConfirmRegenerate] = useState(false)

  if (periods.isError) return <ErrorNotice error={periods.error} onRetry={() => void periods.refetch()} />
  if (periods.data?.length === 0) return <FirstUpload title="Reporte" />
  if (!period || report.isPending) return <Loading />
  if (report.error instanceof ApiError && report.error.status === 404 && periods.data?.includes(period)) {
    return <MissingReport key={period} period={period} />
  }
  if (report.isError) return <ErrorNotice error={report.error} onRetry={() => void report.refetch()} />

  const r = report.data
  const wrong = r.figures.filter((f) => !f.matches)
  const draft = r.status === 'draft'
  const shown = allFigures ? r.figures : r.figures.slice(0, 4)

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Reporte de ${periodLabel(period).toLowerCase()}`}
        badge={draft ? <Pill>Borrador</Pill> : <Pill tone="good">Aprobado</Pill>}
      />
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <article aria-label="Documento del reporte" className="min-w-0 flex-1 space-y-6 rounded-md border border-line bg-surface px-5 py-6 shadow-xl shadow-black/30 md:px-14 md:py-12">
          <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-4">
            <div>
              <p className="text-xs font-semibold tracking-widest text-muted uppercase">Reporte mensual</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">{company.name}, {periodLabel(period).toLowerCase()}</h2>
            </div>
            <p className="text-xs leading-relaxed text-muted md:text-right">
              Datos al {dateOnly(r.data_as_of)}
              <br />
              Generado el {dateOnly(r.generated_at)}
            </p>
          </header>

          {editing ? (
            <Editor report={r} onDone={() => setEditing(false)} />
          ) : (
            <>
              <section className="space-y-3">
                <h3 className="text-lg font-semibold">Resumen ejecutivo</h3>
                {r.summary.map((p, i) => (
                  <p key={i} className="leading-[1.75] text-soft">
                    <Paragraph text={p} figures={r.figures} />
                  </p>
                ))}
              </section>
              <section className="space-y-3">
                <h3 className="text-lg font-semibold">Indicadores</h3>
                <div className="overflow-x-auto rounded-lg border border-line">
                  <table className={`${tableClass} min-w-[560px]`}>
                    <thead className={theadClass}>
                      <tr>
                        <th scope="col" className={cellClass}>Métrica</th>
                        <th scope="col" className={`${cellClass} text-right`}>Mes</th>
                        <th scope="col" className={`${cellClass} text-right`}>Anterior</th>
                        <th scope="col" className={`${cellClass} text-right`}>Variación</th>
                        <th scope="col" className={`${cellClass} text-right`}>Meta</th>
                        <th scope="col" className={cellClass}>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.indicators.map((m) => {
                        const ok = meetsTarget(m.value, m.target, m.better)
                        return (
                          <tr key={m.id}>
                            <th scope="row" className={`${cellClass} font-medium`}>{m.name}</th>
                            <td className={`${cellClass} num text-right`}>{formatValue(m.value, m.format)}</td>
                            <td className={`${cellClass} num text-right text-muted`}>{formatValue(m.previous, m.format)}</td>
                            <td className={`${cellClass} text-right`}><DeltaText delta={formatDelta(m.value, m.previous, m.format, m.delta_kind, m.better)} /></td>
                            <td className={`${cellClass} num text-right text-muted`}>{m.target === null ? '—' : formatValue(m.target, m.format)}</td>
                            <td className={`${cellClass} text-xs font-semibold ${ok ? 'text-good' : 'text-warn-text'}`}>{ok ? 'Cumple' : 'Bajo meta'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="space-y-3">
                <h3 className="text-lg font-semibold">Qué explica la variación</h3>
                <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-soft">
                  {r.explanations.map((p, i) => (
                    <li key={i}>
                      <Paragraph text={p} figures={r.figures} />
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </article>

        <aside aria-label="Revisión" className="w-full space-y-3.5 lg:w-[340px] lg:shrink-0">
          <Card title="Estado">
            <ol className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5">
                <span className="flex size-6 items-center justify-center rounded-full bg-good text-canvas"><CheckIcon size={14} /></span>
                Generado · {dateTime(r.generated_at)} ({r.trigger === 'schedule' ? 'automático' : 'a mano'})
              </li>
              <li className={`flex items-center gap-2.5 ${draft ? 'font-semibold' : ''}`}>
                <span className={`flex size-6 items-center justify-center rounded-full text-xs ${draft ? 'bg-accent text-on-accent' : 'bg-good text-canvas'}`}>
                  {draft ? '2' : <CheckIcon size={14} />}
                </span>
                En revisión
              </li>
              <li className={`flex items-center gap-2.5 ${draft ? 'text-muted' : 'font-semibold'}`}>
                <span className={`flex size-6 items-center justify-center rounded-full text-xs ${draft ? 'border border-field-line' : 'bg-good text-canvas'}`}>
                  {draft ? '3' : <CheckIcon size={14} />}
                </span>
                {draft ? 'Aprobado y publicado' : `Aprobado · ${dateTime(r.approved_at!)}`}
              </li>
            </ol>
          </Card>

          <Card
            title="Verificación de cifras"
            actions={
              <span className={`num text-sm ${wrong.length ? 'text-bad' : 'text-good'}`}>
                {r.figures.length - wrong.length} de {r.figures.length}
              </span>
            }
          >
            <p className="text-xs leading-relaxed text-muted">
              Cada número resaltado en el texto se compara con el cálculo del mes. Si editas el texto, se vuelve a verificar.
            </p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {shown.map((f) => (
                <li key={f.text} className="flex justify-between gap-3">
                  <span className="num">{f.text}</span>
                  <span className={f.matches ? 'text-good' : 'text-bad'}>{f.matches ? 'Coincide' : 'No coincide'}</span>
                </li>
              ))}
            </ul>
            {r.figures.length > 4 && (
              <button type="button" onClick={() => setAllFigures((v) => !v)} className="mt-2 text-sm text-accent-text underline">
                {allFigures ? 'Ver menos' : `Ver las ${r.figures.length} cifras`}
              </button>
            )}
          </Card>

          {draft && r.observations.length > 0 && (
            <section className="space-y-2 rounded-xl border border-warn-line bg-warn-soft/60 p-4">
              <h2 className="text-sm font-semibold text-warn-text">Observaciones de la IA · {r.observations.length}</h2>
              {r.observations.map((o) => (
                <p key={o} className="text-sm leading-relaxed text-soft">
                  {o}
                </p>
              ))}
            </section>
          )}

          {approve.isError && <ErrorNotice error={approve.error} />}
          {regenerate.isError && <ErrorNotice error={regenerate.error} />}

          {draft ? (
            <div className="space-y-2">
              <Button className="w-full" disabled={wrong.length > 0 || approve.isPending || editing} onClick={() => approve.mutate(undefined)}>
                {approve.isPending ? 'Aprobando…' : 'Aprobar y publicar'}
              </Button>
              {wrong.length > 0 && <p className="text-xs text-bad">Corrige las cifras que no coinciden para poder aprobar.</p>}
              <div className="grid grid-cols-2 gap-2">
                <Button variant="subtle" onClick={() => setEditing(true)} disabled={editing}>
                  Editar texto
                </Button>
                <Button variant="subtle" onClick={() => setConfirmRegenerate(true)} disabled={regenerate.isPending}>
                  Regenerar análisis
                </Button>
              </div>
              {confirmRegenerate && (
                <div role="alertdialog" aria-label="Regenerar análisis" className="space-y-2 rounded-lg border border-line bg-raised p-3 text-sm">
                  <p>Se reemplaza el borrador actual, incluidas tus ediciones. ¿Continuar?</p>
                  <div className="flex gap-2">
                    <Button onClick={() => { setConfirmRegenerate(false); setEditing(false); regenerate.mutate(undefined) }}>Regenerar</Button>
                    <Button variant="subtle" onClick={() => setConfirmRegenerate(false)}>Cancelar</Button>
                  </div>
                </div>
              )}
              <p className="text-xs leading-relaxed text-muted">
                Al aprobar se crea el PDF y el enlace web, y las cifras quedan publicadas para tu BI. Cada mes tiene un solo reporte.
              </p>
            </div>
          ) : (
            r.pdf_url && (
              <a href={r.pdf_url} download={`reporte-${r.period}.pdf`} className="flex min-h-11 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent">
                Descargar PDF
              </a>
            )
          )}
        </aside>
      </div>
    </div>
  )
}
