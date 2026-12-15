import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderApp } from './renderApp'

it('approves a report whose figures all match', async () => {
  const { user } = renderApp('/reporte/2026-11')
  const checks = await screen.findByRole('region', { name: 'Verificación de cifras' })
  expect(checks).toHaveTextContent('12 de 12')
  await user.click(screen.getByRole('button', { name: 'Aprobar y publicar' }))
  expect(await screen.findByText('Aprobado', { selector: 'span' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Descargar PDF' })).toBeInTheDocument()
})

it('flags an edited number that is not in the data and blocks the approval', async () => {
  const { user } = renderApp('/reporte/2026-11')
  await user.click(await screen.findByRole('button', { name: 'Editar texto' }))
  const summary = screen.getByLabelText(/Resumen ejecutivo/)
  await user.clear(summary)
  await user.type(summary, 'Noviembre cerró con 13.000 pedidos despachados.')
  await user.click(screen.getByRole('button', { name: 'Guardar y verificar' }))

  const doc = await screen.findByRole('article', { name: 'Documento del reporte' })
  expect(within(doc).getByText('13.000')).toHaveAttribute('title', 'No aparece en el cálculo de noviembre')
  expect(screen.getByRole('button', { name: 'Aprobar y publicar' })).toBeDisabled()
  expect(screen.getByText('Corrige las cifras que no coinciden para poder aprobar.')).toBeInTheDocument()
})

it('asks before regenerating the analysis', async () => {
  const { user } = renderApp('/reporte/2026-11')
  await user.click(await screen.findByRole('button', { name: 'Regenerar análisis' }))
  const dialog = screen.getByRole('alertdialog', { name: 'Regenerar análisis' })
  await user.click(within(dialog).getByRole('button', { name: 'Regenerar' }))
  expect(await screen.findByText(/\(a mano\)/)).toBeInTheDocument()
})
