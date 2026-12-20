import { fireEvent, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import { addUpload } from './mocks/handlers'
import { renderApp } from './renderApp'
import { server } from './setup'

it('rejects files that are not Excel or CSV', async () => {
  renderApp('/fuentes')
  const input = await screen.findByLabelText('Archivo de datos')
  // The file picker already filters by type; this checks what the API answers if one gets through.
  fireEvent.change(input, { target: { files: [new File(['x'], 'reporte.pdf', { type: 'application/pdf' })] } })
  expect(await screen.findByRole('alert')).toHaveTextContent('Solo se aceptan archivos de Excel (.xlsx) o CSV.')
})

it('saves how each column is used', async () => {
  const { user } = renderApp('/fuentes')
  await user.selectOptions(await screen.findByLabelText('Uso de canal'), 'filter')
  await user.click(screen.getByRole('button', { name: 'Guardar uso de columnas' }))
  expect(await screen.findByText('Guardado.')).toBeInTheDocument()
})

it('shows the columns of an uploaded file when they are ready', async () => {
  // jsdom loses the file name on the way, so the upload is answered here.
  server.use(http.post('*/api/v1/sources', () => HttpResponse.json(addUpload('ventas.csv'), { status: 201 })))
  renderApp('/fuentes')
  fireEvent.change(await screen.findByLabelText('Archivo de datos'), { target: { files: [new File(['a'], 'ventas.csv', { type: 'text/csv' })] } })
  expect(await screen.findByText(/Estamos leyendo las columnas de ventas.csv/)).toBeInTheDocument()
  expect(await screen.findByRole('heading', { name: 'Columnas de ventas.csv' }, { timeout: 4_000 })).toBeInTheDocument()
  expect(screen.getByLabelText('Uso de canal')).toHaveValue('dimension')
  expect(screen.getByRole('button', { name: 'Guardar uso de columnas' })).toBeDisabled()
}, 10_000)

it('says why a file could not be read, and stops waiting for it', async () => {
  let requests = 0
  const failed = { ...addUpload('ventas.csv'), status: 'failed' as const, error: 'La hoja está vacía.' }
  server.use(http.get('*/api/v1/sources', () => { requests++; return HttpResponse.json([failed]) }))
  renderApp('/fuentes')
  expect(await screen.findByRole('alert')).toHaveTextContent('La hoja está vacía.')
  expect(screen.getByRole('button', { name: /ventas.csv/ })).toHaveTextContent('No se pudo leer')
  expect(screen.queryByText(/Estamos leyendo/)).not.toBeInTheDocument()
  await new Promise((resolve) => setTimeout(resolve, 2_300))
  expect(requests).toBe(1)
})
