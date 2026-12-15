import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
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
