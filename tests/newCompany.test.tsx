import { screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { state } from './mocks/data'
import { renderApp } from './renderApp'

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
