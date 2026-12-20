import type { ReactNode } from 'react'
import { dateOnly, formatDelta, formatValue, meetsTarget, periodLabel } from '@/shared/lib/format'
import { DeltaText } from '@/shared/ui/charts'
import { cellClass, tableClass, theadClass } from '@/shared/ui/Page'
import type { MetricSnapshot } from '@/features/overview/api'
import type { Figure, Report } from './api'
import { splitFigures } from './figures'

/** Marks each number as checked or not. Without `figures`, it is only text. */
function Paragraph({ text, figures }: { text: string; figures?: Figure[] }) {
  if (!figures) return text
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

function TargetCell({ metric: m }: { metric: MetricSnapshot }) {
  if (m.value === null || m.target === null) {
    return <td className={`${cellClass} text-xs text-muted`}>{m.value === null ? 'Sin datos' : '—'}</td>
  }
  const ok = meetsTarget(m.value, m.target, m.better, m.format)
  return <td className={`${cellClass} text-xs font-semibold ${ok ? 'text-good' : 'text-warn-text'}`}>{ok ? 'Cumple' : 'No cumple'}</td>
}

type Content = Pick<Report, 'period' | 'data_as_of' | 'generated_at' | 'summary' | 'explanations' | 'indicators'>

/** The report as it is read, in the panel and in its web link. `editor` takes the place of the text. */
export function ReportDocument({ report: r, company, figures, editor }: { report: Content; company: string; figures?: Figure[]; editor?: ReactNode }) {
  return (
    <article aria-label="Documento del reporte" className="min-w-0 flex-1 space-y-6 rounded-md border border-line bg-surface px-5 py-6 shadow-xl shadow-black/30 md:px-14 md:py-12">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-muted uppercase">Reporte mensual</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">{company}, {periodLabel(r.period).toLowerCase()}</h2>
        </div>
        <p className="text-xs leading-relaxed text-muted md:text-right">
          Datos al {dateOnly(r.data_as_of)}
          <br />
          Generado el {dateOnly(r.generated_at)}
        </p>
      </header>

      {editor ?? (
        <>
          <section className="space-y-3">
            <h3 className="text-lg font-semibold">Resumen ejecutivo</h3>
            {r.summary.map((p, i) => (
              <p key={i} className="leading-[1.75] text-soft">
                <Paragraph text={p} figures={figures} />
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
                  {r.indicators.map((m) => (
                    <tr key={m.id}>
                      <th scope="row" className={`${cellClass} font-medium`}>{m.name}</th>
                      <td className={`${cellClass} num text-right`}>{formatValue(m.value, m.format)}</td>
                      <td className={`${cellClass} num text-right text-muted`}>{formatValue(m.previous, m.format)}</td>
                      <td className={`${cellClass} text-right`}><DeltaText delta={formatDelta(m.value, m.previous, m.format, m.delta_kind, m.better)} /></td>
                      <td className={`${cellClass} num text-right text-muted`}>{formatValue(m.target, m.format)}</td>
                      <TargetCell metric={m} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          {r.explanations.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-lg font-semibold">Qué explica la variación</h3>
              <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-soft">
                {r.explanations.map((p, i) => (
                  <li key={i}>
                    <Paragraph text={p} figures={figures} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </article>
  )
}
