import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderApp } from './renderApp'

it('shows the month, its metrics against the target and the report to review', async () => {
  renderApp('/')
  const metrics = await screen.findByRole('region', { name: 'Métricas del mes' })
  const onTime = within(metrics).getByRole('heading', { name: 'Entregas a tiempo' }).closest('article')!
  expect(onTime).toHaveTextContent('91,4 %')
  expect(onTime).toHaveTextContent('−1,8 pp')
  expect(onTime).toHaveTextContent('No cumple')
  expect(await screen.findByRole('button', { name: '¿Cómo vamos frente a la meta?' })).toBeInTheDocument()
  expect(screen.queryByText(/datos de ejemplo/)).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Revisar reporte' })).toHaveAttribute('href', '/reporte/2026-11')
})

it('changes to an earlier month', async () => {
  const { user } = renderApp('/')
  await user.selectOptions(await screen.findByLabelText('Periodo'), '2026-10')
  expect(await screen.findByRole('heading', { name: 'Octubre 2026' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ver reporte' })).toBeInTheDocument()
})

it('offers to generate the report of a month that has none', async () => {
  const { user } = renderApp('/')
  await user.selectOptions(await screen.findByLabelText('Periodo'), '2026-09')
  expect(await screen.findByRole('link', { name: 'Generar reporte' })).toHaveAttribute('href', '/reporte/2026-09')
})
