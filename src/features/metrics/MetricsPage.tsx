import { useId, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { fieldErrors } from '@/shared/api/errorMessage'
import { useSources } from '@/features/sources/queries'
import { formatValue, periodLabel, type MetricFormat } from '@/shared/lib/format'
import { Button } from '@/shared/ui/Button'
import { BarList } from '@/shared/ui/charts'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Card, Loading, PageHeader } from '@/shared/ui/Page'
import { inputClass } from '@/shared/ui/TextField'
import type { Filter, Metric, MetricDefinition, Operation } from './api'
import { useMetrics, usePreview, useSaveMetric } from './queries'

const OPERATIONS: { value: Operation; label: string }[] = [
  { value: 'sum', label: 'Suma' },
  { value: 'avg', label: 'Promedio' },
  { value: 'count', label: 'Conteo' },
  { value: 'percent', label: 'Porcentaje' },
]
const OP_LABEL: Record<Operation, string> = { sum: 'Suma', avg: 'Promedio', count: 'Conteo', percent: 'Porcentaje' }
const FORMATS: { value: MetricFormat; label: string }[] = [
  { value: 'integer', label: 'Número entero' },
  { value: 'decimal', label: 'Número, 1 decimal' },
  { value: 'percent', label: 'Porcentaje' },
  { value: 'days', label: 'Días' },
  { value: 'currency', label: 'Pesos' },
]

const EMPTY: MetricDefinition = {
  name: '', source_id: '', operation: 'count', column: null, condition: null, filters: [], dimensions: [],
  target: null, better: 'higher', format: 'integer', delta_kind: 'relative',
}

function Field({ label, children, error }: { label: string; children: (id: string) => ReactNode; error?: string }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children(id)}
      {error && <p className="mt-1 text-xs text-bad">{error}</p>}
    </div>
  )
}

function Chip({ children, onRemove, label }: { children: ReactNode; onRemove: () => void; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft py-1 pr-1 pl-3 text-sm">
      {children}
      <button type="button" aria-label={`Quitar ${label}`} onClick={onRemove} className="flex size-7 items-center justify-center rounded-full text-muted hover:text-ink">
        ×
      </button>
    </span>
  )
}

function Editor({ metric, onSaved }: { metric: Metric | null; onSaved: (m: Metric) => void }) {
  const sources = useSources()
  const [draft, setDef] = useState<MetricDefinition>(metric ?? EMPTY)
  // A new metric starts on the first source once the list arrives.
  const def = draft.source_id ? draft : { ...draft, source_id: sources.data?.[0]?.id ?? '' }
  const save = useSaveMetric()
  const preview = usePreview(def.source_id ? def : null)
  const errors = fieldErrors(save.error)

  const source = sources.data?.find((s) => s.id === def.source_id)
  const columns = source?.columns ?? []
  const dims = columns.filter((c) => c.usage === 'dimension').map((c) => c.name)
  const measures = columns.filter((c) => c.usage === 'measure' || c.type === 'number').map((c) => c.name)
  const filterable = columns.filter((c) => c.usage !== 'id' && c.usage !== 'period_date').map((c) => c.name)
  const set = (patch: Partial<MetricDefinition>) => setDef({ ...def, ...patch })
  const [newFilter, setNewFilter] = useState<Filter>({ column: '', op: 'eq', value: '' })

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <form
        aria-label={metric ? `Editar ${metric.name}` : 'Nueva métrica'}
        className="space-y-5 rounded-xl border border-line bg-surface p-4 md:p-5"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate({ id: metric?.id ?? null, definition: def }, { onSuccess: onSaved })
        }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Nombre" error={errors.name}>
            {(id) => <input id={id} value={def.name} onChange={(e) => set({ name: e.target.value })} className={inputClass} />}
          </Field>
          <Field label="Fuente">
            {(id) => (
              <select id={id} value={def.source_id} onChange={(e) => set({ source_id: e.target.value, column: null, condition: null, filters: [], dimensions: [] })} className={inputClass}>
                {sources.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )}
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Operación</legend>
          <div role="radiogroup" className="flex flex-wrap gap-1 rounded-lg border border-line bg-canvas p-1">
            {OPERATIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={def.operation === o.value}
                onClick={() => set({ operation: o.value, format: o.value === 'percent' ? 'percent' : def.format })}
                className={`min-h-10 flex-1 rounded-md px-3 text-sm ${def.operation === o.value ? 'bg-accent font-semibold text-on-accent' : 'text-muted hover:text-ink'}`}
              >
                {o.label}
              </button>
            ))}
          </div>
        </fieldset>

        {(def.operation === 'sum' || def.operation === 'avg') && (
          <Field label="Columna">
            {(id) => (
              <select id={id} value={def.column ?? ''} onChange={(e) => set({ column: e.target.value || null })} className={inputClass}>
                <option value="">Elige una columna</option>
                {measures.map((c) => <option key={c}>{c}</option>)}
              </select>
            )}
          </Field>
        )}
        {def.operation === 'percent' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Cuenta como sí cuando">
              {(id) => (
                <select id={id} value={def.condition?.column ?? ''} onChange={(e) => set({ condition: e.target.value ? { column: e.target.value, op: 'eq', value: 'Sí' } : null })} className={inputClass}>
                  <option value="">Elige una columna</option>
                  {columns.filter((c) => c.type === 'boolean').map((c) => <option key={c.name} value={c.name}>{c.name} = Sí</option>)}
                </select>
              )}
            </Field>
            <Field label="Sobre el total de">{(id) => <input id={id} value="Filas de la fuente" readOnly className={`${inputClass} text-muted`} />}</Field>
          </div>
        )}

        <div>
          <p className="mb-2 text-sm font-semibold">Filtros</p>
          <div className="flex flex-wrap items-center gap-2">
            {def.filters.map((f, i) => {
              const text = `${f.column} ${f.op === 'eq' ? '=' : '≠'} ${f.value}`
              return <Chip key={text} label={text} onRemove={() => set({ filters: def.filters.filter((_, j) => j !== i) })}>{text}</Chip>
            })}
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <label className="sr-only" htmlFor="nf-col">Columna del filtro</label>
            <select id="nf-col" value={newFilter.column} onChange={(e) => setNewFilter({ ...newFilter, column: e.target.value })} className={inputClass}>
              <option value="">Columna</option>
              {filterable.map((c) => <option key={c}>{c}</option>)}
            </select>
            <label className="sr-only" htmlFor="nf-op">Condición</label>
            <select id="nf-op" value={newFilter.op} onChange={(e) => setNewFilter({ ...newFilter, op: e.target.value as Filter['op'] })} className={inputClass}>
              <option value="eq">es igual a</option>
              <option value="neq">es distinto de</option>
            </select>
            <label className="sr-only" htmlFor="nf-val">Valor</label>
            <input id="nf-val" value={newFilter.value} onChange={(e) => setNewFilter({ ...newFilter, value: e.target.value })} placeholder="Valor" className={inputClass} />
            <Button
              variant="subtle"
              disabled={!newFilter.column || !newFilter.value.trim()}
              onClick={() => {
                set({ filters: [...def.filters, { ...newFilter, value: newFilter.value.trim() }] })
                setNewFilter({ column: '', op: 'eq', value: '' })
              }}
            >
              + Filtro
            </Button>
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">Abrir por</p>
          <div className="flex flex-wrap items-center gap-2">
            {def.dimensions.map((d) => <Chip key={d} label={d} onRemove={() => set({ dimensions: def.dimensions.filter((x) => x !== d) })}>{d}</Chip>)}
            {dims.filter((d) => !def.dimensions.includes(d)).map((d) => (
              <button key={d} type="button" onClick={() => set({ dimensions: [...def.dimensions, d] })} className="min-h-9 rounded-full border border-dashed border-field-line px-3 text-sm text-accent-text">
                + {d}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Meta">
            {(id) => <input id={id} type="number" step="any" value={def.target ?? ''} onChange={(e) => set({ target: e.target.value === '' ? null : Number(e.target.value) })} className={`${inputClass} num`} />}
          </Field>
          <Field label="Mejor si es">
            {(id) => (
              <select id={id} value={def.better} onChange={(e) => set({ better: e.target.value as MetricDefinition['better'] })} className={inputClass}>
                <option value="higher">Mayor</option>
                <option value="lower">Menor</option>
              </select>
            )}
          </Field>
          <Field label="Formato">
            {(id) => (
              <select id={id} value={def.format} onChange={(e) => set({ format: e.target.value as MetricFormat })} className={inputClass}>
                {FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            )}
          </Field>
        </div>

        {preview.data && (
          <details className="border-t border-line pt-4">
            <summary className="cursor-pointer text-sm font-semibold text-muted">Consulta generada (solo lectura)</summary>
            <pre className="num mt-2 overflow-x-auto rounded-lg bg-canvas p-3 text-xs leading-relaxed whitespace-pre-wrap">{preview.data.query}</pre>
          </details>
        )}
        {save.isError && Object.keys(errors).length === 0 && <ErrorNotice error={save.error} />}
        {save.isSuccess && <p role="status" className="text-sm text-good">Métrica guardada.</p>}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Guardando…' : 'Guardar métrica'}
        </Button>
      </form>

      <aside aria-label="Vista previa" className="space-y-3 rounded-xl border border-line bg-surface p-4 md:p-5">
        <p className="text-sm text-muted">{preview.data ? `Vista previa · ${periodLabel(preview.data.period).toLowerCase()}` : 'Vista previa'}</p>
        {preview.isError && <ErrorNotice error={preview.error} />}
        {preview.data ? (
          <>
            <p className="num text-4xl font-medium">{formatValue(preview.data.value, def.format)}</p>
            {def.target !== null && (
              <p className="text-sm text-muted">Meta {formatValue(def.target, def.format)}</p>
            )}
            {preview.data.breakdown.length > 0 && (
              <BarList
                rows={preview.data.breakdown.flatMap((b) => (b.value === null ? [] : [{ label: b.label, value: b.value }]))}
                format={(v) => formatValue(v, def.format)}
                // A target for the whole month does not apply to each group of a count or a sum.
                target={def.operation === 'percent' || def.operation === 'avg' ? def.target : null}
              />
            )}
            <p className="text-xs text-muted">Calculado sobre {formatValue(preview.data.rows, 'integer')} filas.</p>
          </>
        ) : (
          !preview.isError && <p className="text-sm text-muted">Elige una fuente para ver el resultado.</p>
        )}
      </aside>
    </div>
  )
}

export function MetricsPage() {
  const { metricId } = useParams()
  const navigate = useNavigate()
  const metrics = useMetrics()

  if (metrics.isPending) return <Loading />
  if (metrics.isError) return <ErrorNotice error={metrics.error} onRetry={() => void metrics.refetch()} />

  const creating = metricId === 'nueva'
  const selected = creating ? null : (metrics.data.find((m) => m.id === metricId) ?? (metricId ? undefined : (metrics.data[0] ?? null)))

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Se definen una vez y se calculan cada mes con código"
        title="Métricas"
        actions={
          <Link to="/metricas/nueva" className="flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent">
            + Nueva métrica
          </Link>
        }
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav aria-label="Lista de métricas" className="flex flex-col gap-0.5 self-start rounded-xl border border-line bg-surface p-2">
          {metrics.data.length === 0 && <p className="px-3 py-2.5 text-sm text-muted">Todavía no hay métricas. Crea la primera.</p>}
          {metrics.data.map((m) => (
            <Link
              key={m.id}
              to={`/metricas/${m.id}`}
              aria-current={selected?.id === m.id ? 'page' : undefined}
              className={`rounded-lg px-3 py-2.5 ${selected?.id === m.id ? 'bg-accent-soft' : 'hover:bg-raised'}`}
            >
              <span className="block text-sm font-semibold">{m.name}</span>
              <span className="block text-xs text-muted">{OP_LABEL[m.operation]} · meta {m.target === null ? '—' : formatValue(m.target, m.format)}</span>
            </Link>
          ))}
        </nav>
        {selected === undefined ? (
          <Card>
            <p className="text-muted">Esa métrica no existe.</p>
          </Card>
        ) : (
          <Editor key={selected?.id ?? 'nueva'} metric={selected} onSaved={(m) => navigate(`/metricas/${m.id}`)} />
        )}
      </div>
    </div>
  )
}
