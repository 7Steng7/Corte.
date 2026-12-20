import { delay, http, HttpResponse } from 'msw'
import type { MetricDefinition, Preview } from '@/features/metrics/api'
import type { Answer } from '@/features/questions/api'
import type { SettingsPatch } from '@/features/settings/api'
import type { Source } from '@/features/sources/api'
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/shared/demo'
import { CHANNELS, checkFigures, draftReport, finishReading, overview, REGIONS, resetState, session, state, WAREHOUSES } from './data'
import { reportPdf } from './pdf'

const api = (path: string) => `*/api/v1${path}`

const problem = (status: number, title: string, detail?: string) =>
  HttpResponse.json({ type: 'about:blank', title, status, detail }, { status, headers: { 'Content-Type': 'application/problem+json' } })

const unauthorized = () => problem(401, 'Unauthorized')

// In the browser the fake session survives a reload, like the real cookie would.
const KEY = 'corte-mock-session'
function setLoggedIn(value: boolean) {
  state.loggedIn = value
  try {
    if (value) globalThis.sessionStorage?.setItem(KEY, '1')
    else globalThis.sessionStorage?.removeItem(KEY)
  } catch {
    // Storage can be blocked; the session then lasts until the next reload.
  }
}
export function restoreMockSession() {
  try {
    if (globalThis.sessionStorage?.getItem(KEY) === '1') state.loggedIn = true
  } catch {
    // Same as above.
  }
}

/** Opens a session without the login form, for tests. */
export function startMockSession() {
  state.loggedIn = true
}

export function resetMocks() {
  resetState()
}

const DIMENSIONS: Record<string, typeof REGIONS> = { region: REGIONS, bodega: WAREHOUSES, canal: CHANNELS }

function preview(definition: MetricDefinition): Preview {
  const dimension = definition.dimensions[0] ?? 'region'
  const groups = DIMENSIONS[dimension] ?? REGIONS
  const pick = (g: (typeof REGIONS)[number]) => {
    switch (definition.operation) {
      case 'percent':
        return g.on_time
      case 'avg':
        return definition.column === 'costo_pedido' ? g.cost : g.days
      case 'count':
      case 'sum':
        return g.rows
    }
  }
  const rows = groups.reduce((sum, g) => sum + g.rows, 0)
  const breakdown = groups.map((g) => ({ label: g.label, rows: g.rows, value: pick(g) }))
  const value =
    definition.operation === 'count' || definition.operation === 'sum'
      ? rows
      : Math.round((breakdown.reduce((sum, b) => sum + b.value * b.rows, 0) / rows) * 10) / 10
  const where = [...definition.filters.map((f) => `${f.column} ${f.op === 'eq' ? '=' : '<>'} '${f.value}'`), 'fecha BETWEEN ? AND ?']
  const select =
    definition.operation === 'percent' && definition.condition
      ? `avg(${definition.condition.column} = '${definition.condition.value}') * 100`
      : definition.operation === 'count'
        ? 'count(*)'
        : `${definition.operation}(${definition.column ?? '?'})`
  return {
    period: '2026-11',
    value: definition.operation === 'percent' ? 91.4 : value,
    previous: null,
    rows,
    breakdown,
    query: `SELECT ${dimension}, ${select} AS valor\nFROM fuente\nWHERE ${where.join(' AND ')}\nGROUP BY ${dimension}`,
  }
}

const norm = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,]/g, ' ')

/** Stands in for the AI: picks the approved question closest to the wording. */
function answer(text: string): Answer {
  const t = norm(text)
  const has = (...words: string[]) => words.some((w) => t.includes(w))
  const approved = (id: string) => state.questions.find((q) => q.id === id && q.status === 'approved')
  const regionQ = approved('q2')
  if (regionQ && has('region', 'parte del pais', 'zona', 'donde llegamos tarde') && has('entrega', 'tiempo', 'tarde', 'fallando')) {
    return {
      kind: 'answer', understood_as: { id: regionQ.id, text: regionQ.text }, period: '2026-11', format: 'percent', highlight: 'Caribe',
      text: 'La región Caribe tiene el menor porcentaje de entregas a tiempo: 84,0 %, 11 puntos bajo la meta del 95 %. Las demás están entre 92,6 % y 94,8 %.',
      rows: [...REGIONS].sort((a, b) => a.on_time - b.on_time).map((r) => ({ label: r.label, value: r.on_time })),
    }
  }
  const warehouseQ = approved('q5')
  if (warehouseQ && has('bodega', 'inventario') && has('quiebre', 'sin inventario', 'sin producto', 'stock')) {
    return {
      kind: 'answer', understood_as: { id: warehouseQ.id, text: warehouseQ.text }, period: '2026-11', format: 'integer', highlight: 'Barranquilla',
      text: 'Barranquilla tuvo 21 de los 37 quiebres de stock de noviembre.',
      rows: [{ label: 'Barranquilla', value: 21 }, { label: 'Cali', value: 8 }, { label: 'Medellín', value: 5 }, { label: 'Bogotá', value: 3 }],
    }
  }
  const ordersQ = approved('q3')
  if (ordersQ && has('pedidos', 'despach') && !has('region', 'bodega')) {
    return { kind: 'answer', understood_as: { id: ordersQ.id, text: ordersQ.text }, period: '2026-11', format: 'integer', highlight: null, text: 'En noviembre se despacharon 12.480 pedidos, 6,2 % más que en octubre y por encima de la meta de 12.000.', rows: [{ label: 'Octubre', value: 11752 }, { label: 'Noviembre', value: 12480 }] }
  }
  const goalQ = approved('q1')
  if (goalQ && has('meta', 'cumpliendo', 'objetivo')) {
    return { kind: 'answer', understood_as: { id: goalQ.id, text: goalQ.text }, period: '2026-11', format: 'integer', highlight: null, text: 'Dos de seis métricas cumplen la meta: pedidos despachados y rotación de inventario. Entregas a tiempo, tiempo de entrega, quiebres de stock y costo por pedido están por fuera.', rows: [] }
  }
  return { kind: 'no_metric', text: 'No hay una métrica ni una pregunta aprobada que responda esto, así que no puedo contestar con datos verificados.' }
}

export const handlers = [
  http.post(api('/auth/login'), async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string }
    await delay(150)
    if (body.email !== DEMO_EMAIL || body.password !== DEMO_PASSWORD) return problem(401, 'Unauthorized', 'El correo o la contraseña no son correctos.')
    setLoggedIn(true)
    return HttpResponse.json(session)
  }),
  http.get(api('/auth/session'), () => (state.loggedIn ? HttpResponse.json(session) : unauthorized())),
  http.post(api('/auth/logout'), () => {
    setLoggedIn(false)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(api('/periods'), () => (state.loggedIn ? HttpResponse.json(state.periods) : unauthorized())),
  http.get(api('/overview/:period'), ({ params }) => {
    if (!state.loggedIn) return unauthorized()
    if (!state.periods.includes(String(params.period))) return problem(404, 'Not Found', 'No hay datos para ese mes.')
    return HttpResponse.json(overview(String(params.period)))
  }),

  http.get(api('/reports/:period'), ({ params }) => {
    if (!state.loggedIn) return unauthorized()
    const report = state.reports[String(params.period)]
    return report ? HttpResponse.json(report) : noReport()
  }),
  http.post(api('/reports/:period'), async ({ params }) => {
    if (!state.loggedIn) return unauthorized()
    const period = String(params.period)
    if (!state.periods.includes(period)) return problem(404, 'Not Found', 'No hay datos para ese mes.')
    if (state.reports[period]) return problem(409, 'Conflict', 'Este mes ya tiene un reporte.')
    await delay(400)
    return HttpResponse.json(writeReport(period), { status: 201 })
  }),
  http.patch(api('/reports/:period'), async ({ params, request }) => {
    if (!state.loggedIn) return unauthorized()
    const period = String(params.period)
    const report = state.reports[period]
    if (!report) return noReport()
    if (report.status === 'approved') return problem(409, 'Conflict', 'El reporte ya está aprobado y no se puede editar.')
    const body = (await request.json()) as { summary: string[]; explanations: string[] }
    state.reports[period] = { ...report, summary: body.summary, explanations: body.explanations, figures: checkFigures(period, [...body.summary, ...body.explanations]) }
    return HttpResponse.json(state.reports[period])
  }),
  http.post(api('/reports/:period/approve'), async ({ params }) => {
    if (!state.loggedIn) return unauthorized()
    const period = String(params.period)
    const report = state.reports[period]
    if (!report) return noReport()
    const wrong = report.figures.filter((f) => !f.matches)
    if (wrong.length) return problem(409, 'Conflict', `Hay cifras que no coinciden con los datos: ${wrong.map((f) => f.text).join(', ')}. Corrígelas antes de aprobar.`)
    await delay(300)
    state.reports[period] = { ...report, status: 'approved', approved_at: new Date().toISOString(), pdf_url: reportPdf(report, session.company.name), web_url: `/r/demo-${period}` }
    return HttpResponse.json(state.reports[period])
  }),
  http.post(api('/reports/:period/regenerate'), async ({ params }) => {
    if (!state.loggedIn) return unauthorized()
    const period = String(params.period)
    const report = state.reports[period]
    if (!report) return noReport()
    if (report.status === 'approved') return problem(409, 'Conflict', 'Este mes ya tiene un reporte aprobado; no se reemplaza.')
    await delay(400)
    return HttpResponse.json(writeReport(period))
  }),

  http.get(api('/public/reports/:token'), ({ params }) => {
    // A new tab starts the demo again, where the report may still be a draft: it is shown anyway.
    const report = state.reports[String(params.token).replace(/^demo-/, '')]
    if (!report) return problem(404, 'Not Found', 'Este enlace no existe o dejó de funcionar.')
    const { period, data_as_of, generated_at, summary, explanations, indicators } = report
    const company = session.company.name
    return HttpResponse.json({ company, period, data_as_of, generated_at, summary, explanations, indicators, pdf_url: report.pdf_url ?? reportPdf(report, company) })
  }),

  http.get(api('/metrics'), () => (state.loggedIn ? HttpResponse.json(state.metrics) : unauthorized())),
  http.post(api('/metrics/preview'), async ({ request }) => {
    if (!state.loggedIn) return unauthorized()
    return HttpResponse.json(preview((await request.json()) as MetricDefinition))
  }),
  http.post(api('/metrics'), async ({ request }) => {
    if (!state.loggedIn) return unauthorized()
    const body = (await request.json()) as MetricDefinition
    if (!body.name.trim()) return HttpResponse.json({ title: 'Unprocessable Entity', status: 422, errors: [{ field: 'body.name', message: 'Value error, Escribe un nombre.' }] }, { status: 422 })
    const metric = { ...body, id: `m${state.metrics.length + 1}` }
    state.metrics.push(metric)
    return HttpResponse.json(metric, { status: 201 })
  }),
  http.patch(api('/metrics/:id'), async ({ params, request }) => {
    if (!state.loggedIn) return unauthorized()
    const body = (await request.json()) as MetricDefinition
    if (!body.name.trim()) return HttpResponse.json({ title: 'Unprocessable Entity', status: 422, errors: [{ field: 'body.name', message: 'Value error, Escribe un nombre.' }] }, { status: 422 })
    const index = state.metrics.findIndex((m) => m.id === params.id)
    if (index < 0) return problem(404, 'Not Found')
    state.metrics[index] = { ...body, id: String(params.id) }
    return HttpResponse.json(state.metrics[index])
  }),

  http.get(api('/sources'), () => {
    if (!state.loggedIn) return unauthorized()
    const now = Date.now()
    for (const s of state.sources) if (s.status === 'reading' && now - Date.parse(s.updated_at) > 1_000) finishReading(s)
    return HttpResponse.json(state.sources)
  }),
  http.post(api('/sources'), async ({ request }) => {
    if (!state.loggedIn) return unauthorized()
    const file = (await request.formData()).get('file')
    // Duck-typed: in tests the File comes from jsdom and is not this realm's File.
    if (!file || typeof file === 'string') return problem(400, 'Bad Request', 'Selecciona un archivo.')
    if (!/\.(xlsx|csv)$/i.test(file.name)) return problem(422, 'Unprocessable Entity', 'Solo se aceptan archivos de Excel (.xlsx) o CSV.')
    if (file.size > 20 * 1024 * 1024) return problem(413, 'Payload Too Large', 'El archivo pesa más de 20 MB.')
    await delay(300)
    return HttpResponse.json(addUpload(file.name), { status: 201 })
  }),
  http.patch(api('/sources/:id/columns'), async ({ params, request }) => {
    if (!state.loggedIn) return unauthorized()
    const body = (await request.json()) as { columns: { name: string; usage: Source['columns'][number]['usage'] }[] }
    const source = state.sources.find((s) => s.id === params.id)
    if (!source) return problem(404, 'Not Found')
    source.columns = source.columns.map((c) => ({ ...c, usage: body.columns.find((b) => b.name === c.name)?.usage ?? c.usage }))
    return HttpResponse.json(source)
  }),

  http.get(api('/questions'), () => (state.loggedIn ? HttpResponse.json(state.questions) : unauthorized())),
  http.post(api('/questions/ask'), async ({ request }) => {
    if (!state.loggedIn) return unauthorized()
    const { text } = (await request.json()) as { text: string }
    if (!text.trim()) return problem(422, 'Unprocessable Entity', 'Escribe una pregunta.')
    await delay(250)
    return HttpResponse.json(answer(text))
  }),
  http.post(api('/questions/:id/approve'), ({ params }) => {
    if (!state.loggedIn) return unauthorized()
    const q = state.questions.find((x) => x.id === params.id)
    if (!q) return problem(404, 'Not Found')
    q.status = 'approved'
    return HttpResponse.json(q)
  }),
  http.delete(api('/questions/:id'), ({ params }) => {
    if (!state.loggedIn) return unauthorized()
    state.questions = state.questions.filter((x) => x.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get(api('/settings'), () => (state.loggedIn ? HttpResponse.json(state.settings) : unauthorized())),
  http.patch(api('/settings'), async ({ request }) => {
    if (!state.loggedIn) return unauthorized()
    const patch = (await request.json()) as SettingsPatch
    if (patch.retention_months !== undefined && (patch.retention_months < 13 || patch.retention_months > 37)) {
      return problem(422, 'Unprocessable Entity', 'La retención va de 13 a 37 meses.')
    }
    const schedule = { ...state.settings.schedule, ...patch.schedule }
    schedule.next_run_at = schedule.enabled ? '2027-01-06T06:00:00-05:00' : null
    state.settings = { ...state.settings, schedule, retention_months: patch.retention_months ?? state.settings.retention_months }
    return HttpResponse.json(state.settings)
  }),
  http.post(api('/settings/bi/rotate'), () => {
    if (!state.loggedIn) return unauthorized()
    const token = Math.random().toString(16).slice(2, 14)
    state.settings = { ...state.settings, bi: { ...state.settings.bi, url: `https://api.corte.example/api/v1/datasets/demo-${token}.csv`, last_read_at: null } }
    return HttpResponse.json(state.settings)
  }),
]

/** A file just uploaded: its columns arrive later, like in the real API. */
export function addUpload(name: string): Source {
  const csv = /\.csv$/i.test(name)
  const source: Source = {
    id: `s${state.sources.length + 1}`, name, kind: csv ? 'csv' : 'excel', detail: `${csv ? 'CSV' : 'Excel'} · columnas de ejemplo`, status: 'reading', error: null,
    rows: 0, updated_at: new Date().toISOString(), warnings: 0, columns: [], quality: { read: 0, duplicates: 0, out_of_period: 0, missing_dimension: 0 },
  }
  state.sources.push(source)
  return source
}

const noReport = () => problem(404, 'Not Found', 'Ese mes no tiene un reporte.')

function writeReport(period: string) {
  const report = { ...draftReport(period), trigger: 'manual' as const, generated_at: new Date().toISOString() }
  state.reports[period] = report
  return report
}
