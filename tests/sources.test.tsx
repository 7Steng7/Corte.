import { fireEvent, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderApp } from './renderApp'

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
