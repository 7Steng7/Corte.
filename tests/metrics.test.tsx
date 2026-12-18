import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderApp } from './renderApp'

it('previews a metric as it is defined', async () => {
  renderApp('/metricas/m2')
  const preview = await screen.findByRole('complementary', { name: 'Vista previa' })
  expect(await screen.findByText('91,4 %', { selector: 'p' })).toBeInTheDocument()
  expect(preview).toHaveTextContent('Caribe')
  expect(preview).toHaveTextContent('Vista previa · noviembre 2026')
})

it('marks the field the API rejects', async () => {
  const { user } = renderApp('/metricas/nueva')
  await screen.findByRole('form', { name: 'Nueva métrica' })
  await user.click(screen.getByRole('button', { name: 'Guardar métrica' }))
  expect(await screen.findByText('Escribe un nombre.')).toBeInTheDocument()
})

it('creates a metric and lists it', async () => {
  const { user, router } = renderApp('/metricas/nueva')
  await user.type(await screen.findByLabelText('Nombre'), 'Pedidos por canal')
  await user.click(screen.getByRole('button', { name: 'Guardar métrica' }))
  expect(await screen.findByRole('link', { name: /Pedidos por canal/ })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/metricas/m7')
})
