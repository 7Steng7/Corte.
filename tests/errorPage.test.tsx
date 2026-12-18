import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { renderApp } from './renderApp'
import { server } from './setup'

beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
afterEach(() => void vi.restoreAllMocks())

it('keeps the menu when a screen breaks', async () => {
  // An answer the screen does not expect makes it throw while rendering.
  server.use(http.get('*/api/v1/metrics', () => HttpResponse.json({})))
  const { user } = renderApp('/metricas')
  expect(await screen.findByRole('heading', { name: 'Algo falló en esta pantalla' })).toBeInTheDocument()
  expect(screen.getAllByRole('navigation', { name: 'Menú principal' })).not.toHaveLength(0)
  await user.click(screen.getByRole('link', { name: 'Ir al inicio' }))
  expect(await screen.findByRole('heading', { name: 'Noviembre 2026' })).toBeInTheDocument()
})
