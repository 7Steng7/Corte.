import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderApp } from './renderApp'

it('approves a report whose figures all match', async () => {
  const { user } = renderApp('/reporte/2026-11')
  const checks = await screen.findByRole('region', { name: 'Verificación de cifras' })
  expect(checks).toHaveTextContent('12 de 12')
  await user.click(screen.getByRole('button', { name: 'Aprobar y publicar' }))
  expect(await screen.findByText('Aprobado', { selector: 'span' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Descargar PDF' })).toHaveAttribute('download', 'reporte-2026-11.pdf')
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

it('generates the report of a month that has none', async () => {
  const { user } = renderApp('/reporte/2026-09')
  await user.click(await screen.findByRole('button', { name: 'Generar reporte' }))
  expect(await screen.findByText('Borrador', { selector: 'span' })).toBeInTheDocument()
  expect(screen.getByRole('article', { name: 'Documento del reporte' })).toHaveTextContent('Septiembre cerró con 11.600 pedidos')
  expect(screen.getByRole('heading', { name: 'Operaciones Ejemplo SAS, septiembre 2026' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Aprobar y publicar' })).toBeEnabled()
})

it('opens the approved report of an earlier month', async () => {
  renderApp('/reporte/2026-10')
  expect(await screen.findByText('Aprobado', { selector: 'span' })).toBeInTheDocument()
})

it('does not offer to generate a month without data', async () => {
  renderApp('/reporte/2020-01')
  expect(await screen.findByRole('alert')).toHaveTextContent('Ese mes no tiene un reporte.')
  expect(screen.queryByRole('button', { name: 'Generar reporte' })).not.toBeInTheDocument()
})

it('copies the web link of an approved report', async () => {
  const { user } = renderApp('/reporte/2026-10')
  await user.click(await screen.findByRole('button', { name: 'Copiar enlace web' }))
  expect(await screen.findByText(/Enlace copiado/)).toBeInTheDocument()
  expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/r/demo-2026-10`)
})

it('opens the web link without a session, only to read', async () => {
  renderApp('/r/demo-2026-10', { loggedIn: false })
  expect(await screen.findByRole('heading', { name: 'Operaciones Ejemplo SAS, octubre 2026' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Descargar PDF' })).toHaveAttribute('download', 'reporte-2026-10.pdf')
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
  expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'noindex')
})

it('says when a web link does not exist', async () => {
  renderApp('/r/otro', { loggedIn: false })
  expect(await screen.findByRole('alert')).toHaveTextContent('Este enlace no existe o dejó de funcionar.')
})
