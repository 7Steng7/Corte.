import { useRef, useState } from 'react'
import { dateTime, formatValue } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Card, cellClass, Loading, PageHeader, tableClass, theadClass } from '@/shared/ui/Page'
import { inputClass } from '@/shared/ui/TextField'
import type { ColumnType, ColumnUsage, Source } from './api'
import { useSources, useUpdateColumns, useUpload } from './queries'

const TYPE_LABEL: Record<ColumnType, string> = { text: 'Texto', number: 'Número', date: 'Fecha', boolean: 'Sí / No' }
const USAGE: { value: ColumnUsage; label: string }[] = [
  { value: 'id', label: 'Identificador' },
  { value: 'period_date', label: 'Fecha del periodo' },
  { value: 'dimension', label: 'Dimensión' },
  { value: 'measure', label: 'Medida' },
  { value: 'filter', label: 'Filtro' },
  { value: 'ignore', label: 'Ignorar' },
]

function Columns({ source }: { source: Source }) {
  const [usage, setUsage] = useState(() => Object.fromEntries(source.columns.map((c) => [c.name, c.usage])))
  const save = useUpdateColumns()
  const changed = source.columns.some((c) => usage[c.name] !== c.usage)
  if (source.columns.length === 0 && source.status !== 'reading') return null
  if (source.columns.length === 0) {
    return <Card><p role="status" className="text-sm text-muted">Estamos leyendo las columnas de {source.name}. Aparecerán aquí en unos segundos.</p></Card>
  }
  return (
    <section aria-label={`Columnas de ${source.name}`} className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Columnas de {source.name}</h2>
        <span className="text-sm text-muted">Tipos detectados al subir; revisa el uso de cada una</span>
      </div>
      <div className="relative overflow-x-auto rounded-xl border border-line bg-surface">
        <table className={`${tableClass} min-w-[600px]`}>
          <thead className={theadClass}>
            <tr>
              <th scope="col" className={cellClass}>Columna</th>
              <th scope="col" className={cellClass}>Tipo</th>
              <th scope="col" className={cellClass}>Ejemplo</th>
              <th scope="col" className={`${cellClass} w-[220px]`}>Uso</th>
            </tr>
          </thead>
          <tbody>
            {source.columns.map((c) => (
              <tr key={c.name}>
                <th scope="row" className={`${cellClass} num font-medium`}>{c.name}</th>
                <td className={cellClass}>{TYPE_LABEL[c.type]}</td>
                <td className={`${cellClass} num text-muted`}>{c.sample}</td>
                <td className={cellClass}>
                  <label className="sr-only" htmlFor={`use-${c.name}`}>Uso de {c.name}</label>
                  <select id={`use-${c.name}`} value={usage[c.name]} onChange={(e) => setUsage({ ...usage, [c.name]: e.target.value as ColumnUsage })} className={`${inputClass} py-2`}>
                    {USAGE.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {save.isError && <ErrorNotice error={save.error} />}
      <div className="flex items-center gap-3">
        <Button disabled={!changed || save.isPending} onClick={() => save.mutate({ id: source.id, columns: source.columns.map((c) => ({ name: c.name, usage: usage[c.name]! })) })}>
          {save.isPending ? 'Guardando…' : 'Guardar uso de columnas'}
        </Button>
        {save.isSuccess && !changed && <span role="status" className="text-sm text-good">Guardado.</span>}
      </div>
    </section>
  )
}

function StatusText({ source: s }: { source: Source }) {
  const [text, tone] =
    s.status === 'reading' ? ['Leyendo…', 'text-muted']
    : s.status === 'failed' ? ['No se pudo leer', 'text-bad']
    : s.warnings ? [s.warnings === 1 ? '1 aviso' : `${s.warnings} avisos`, 'text-warn-text']
    : ['Listo', 'text-good']
  return <span className={`shrink-0 text-xs font-semibold ${tone}`}>{text}</span>
}

export function SourcesPage() {
  const sources = useSources()
  const upload = useUpload()
  const [selectedId, setSelectedId] = useState<string>()
  const fileInput = useRef<HTMLInputElement>(null)

  if (sources.isPending) return <Loading />
  if (sources.isError) return <ErrorNotice error={sources.error} onRetry={() => void sources.refetch()} />

  const selected = sources.data.find((s) => s.id === selectedId) ?? sources.data[0]

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Los archivos con los que Corte calcula cada mes"
        title="Fuentes de datos"
        actions={
          <>
            <Button variant="subtle" disabled title="Disponible cuando se conecte la cuenta de Google">
              Conectar Google Sheets
            </Button>
            <Button onClick={() => fileInput.current?.click()} disabled={upload.isPending}>
              {upload.isPending ? 'Subiendo…' : 'Subir Excel o CSV'}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".xlsx,.csv"
              className="sr-only"
              aria-label="Archivo de datos"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) upload.mutate(file, { onSuccess: (s) => setSelectedId(s.id) })
                e.target.value = ''
              }}
            />
          </>
        }
      />
      {upload.isError && <ErrorNotice error={upload.error} />}

      {sources.data.length === 0 && (
        <Card title="Todavía no hay fuentes">
          <p className="text-sm text-muted">Sube el archivo de Excel o CSV con los datos del mes para empezar.</p>
        </Card>
      )}

      <section aria-label="Fuentes" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sources.data.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s.id === selected?.id}
            onClick={() => setSelectedId(s.id)}
            className={`flex flex-col gap-1 rounded-xl bg-surface p-4 text-left ${s.id === selected?.id ? 'border-2 border-accent' : 'border border-line'}`}
          >
            <span className="flex w-full justify-between gap-2">
              <strong>{s.name}</strong>
              <StatusText source={s} />
            </span>
            <span className="text-sm text-muted">{s.detail}</span>
            <span className="num text-sm">{formatValue(s.rows, 'integer')} filas · {s.columns.length} columnas</span>
            <span className="text-xs text-muted">Actualizado: {dateTime(s.updated_at)}</span>
          </button>
        ))}
      </section>

      {selected && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {/* The key changes when the columns arrive, so the form starts with them. */}
          <div className="min-w-0 space-y-4">
            {selected.status === 'failed' && (
              <div role="alert" className="rounded-xl border border-bad bg-bad-soft p-4 text-sm">
                <p className="font-semibold">No pudimos leer el último archivo de {selected.name}</p>
                <p className="mt-1">{selected.error}</p>
                {selected.columns.length > 0 && <p className="mt-1">Los datos anteriores siguen disponibles.</p>}
              </div>
            )}
            <Columns key={`${selected.id}-${selected.columns.length}`} source={selected} />
          </div>
          <aside className="space-y-3.5">
            <Card title="Calidad de los datos">
              <dl className="space-y-2 text-sm">
                {[
                  ['Filas leídas', selected.quality.read],
                  ['Filas duplicadas (se omiten)', selected.quality.duplicates],
                  ['Filas sin fecha válida', selected.quality.out_of_period],
                  ['Filas sin dimensión', selected.quality.missing_dimension],
                ].map(([label, value]) => (
                  <div key={label} className={`flex justify-between gap-3 ${label === 'Filas sin dimensión' && Number(value) > 0 ? 'text-warn-text' : ''}`}>
                    <dt>{label}</dt>
                    <dd className="num">{formatValue(Number(value), 'integer')}</dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card title="Cómo llega cada mes">
              <p className="text-sm leading-relaxed text-muted">
                Sube el archivo del mes con las mismas columnas, o deja que Google Sheets sincronice solo. Si una columna cambia de
                nombre, Corte te avisa antes de calcular.
              </p>
            </Card>
          </aside>
        </div>
      )}
    </div>
  )
}
