import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, it } from 'vitest'
import { overview, state } from './mocks/data'
import { renderApp } from './renderApp'
import { server } from './setup'

beforeEach(() => {
  state.periods = []
  state.sources = []
  state.metrics = []
})

it.each(['/', '/reporte'])('invites a new company to upload its first file at %s', async (path) => {
  renderApp(path)
  expect(await screen.findByRole('link', { name: 'Subir el primer archivo' })).toHaveAttribute('href', '/fuentes')
})

it('says there are no sources yet', async () => {
  renderApp('/fuentes')
  expect(await screen.findByRole('heading', { name: 'Todavía no hay fuentes' })).toBeInTheDocument()
})

it('opens the editor when there are no metrics', async () => {
  renderApp('/metricas')
  expect(await screen.findByRole('form', { name: 'Nueva métrica' })).toBeInTheDocument()
})

it('shows the month once the first file has been read', async () => {
  const { router } = renderApp('/')
  await screen.findByRole('link', { name: 'Subir el primer archivo' })
  await router.navigate('/fuentes')
  await screen.findByRole('heading', { name: 'Fuentes de datos' })
  state.periods = ['2026-11']
  await router.navigate('/')
  expect(await screen.findByRole('heading', { name: 'Noviembre 2026' })).toBeInTheDocument()
})

it('shows a first month, with nothing to compare and a metric without data', async () => {
  state.periods = ['2026-11']
  const month = overview('2026-11')
  const metrics = month.metrics.slice(0, 2).map((m, i) => ({ ...m, value: i ? null : m.value, previous: null, history: [] }))
  server.use(http.get('*/api/v1/overview/:period', () => HttpResponse.json({ ...month, metrics })))
  renderApp('/')
  const [first, second] = await screen.findAllByRole('article')
  expect(first).toHaveTextContent('Sin mes anterior')
  expect(second).toHaveTextContent('—Sin datos este mes')
})

it('asks for the first metric when the data is ready', async () => {
  state.periods = ['2026-11']
  server.use(http.get('*/api/v1/overview/:period', () => HttpResponse.json({ ...overview('2026-11'), metrics: [], highlight: null })))
  renderApp('/')
  expect(await screen.findByRole('link', { name: 'Crear métrica' })).toHaveAttribute('href', '/metricas')
})

it('explains where the questions come from', async () => {
  state.questions = []
  renderApp('/preguntas')
  expect(await screen.findByRole('heading', { name: 'Todavía no hay preguntas' })).toBeInTheDocument()
})
