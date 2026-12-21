import { screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { state } from './mocks/data'
import { renderApp } from './renderApp'

it('turns the automatic report off and on', async () => {
  const { user } = renderApp('/ajustes')
  const toggle = await screen.findByRole('switch', { name: 'Reporte automático' })
  expect(toggle).toBeChecked()
  await user.click(toggle)
  expect(await screen.findByText('El reporte automático está desactivado.')).toBeInTheDocument()
  expect(toggle).not.toBeChecked()
})

it('replaces the BI link after confirming', async () => {
  const { user } = renderApp('/ajustes')
  const link = await screen.findByLabelText('Enlace de datos')
  const before = (link as HTMLInputElement).value
  await user.click(screen.getByRole('button', { name: 'Regenerar enlace' }))
  await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Regenerar' }))
  await screen.findByText('Todavía no')
  expect((screen.getByLabelText('Enlace de datos') as HTMLInputElement).value).not.toBe(before)
})

it('asks before keeping fewer months, because data is deleted', async () => {
  const { user } = renderApp('/ajustes')
  const select = await screen.findByLabelText('Conservar los datos subidos')
  await user.selectOptions(select, '13')
  const dialog = screen.getByRole('alertdialog', { name: 'Conservar menos datos' })
  await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
  expect(select).toHaveValue('25')

  await user.selectOptions(select, '13')
  await user.click(screen.getByRole('button', { name: 'Conservar 13 meses' }))
  await vi.waitFor(() => expect(state.settings.retention_months).toBe(13))
  await user.selectOptions(select, '37')
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  await vi.waitFor(() => expect(state.settings.retention_months).toBe(37))
})
