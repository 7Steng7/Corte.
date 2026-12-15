import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderApp } from './renderApp'

it('sends people without a session to the login', async () => {
  renderApp('/reporte', { loggedIn: false })
  expect(await screen.findByRole('heading', { name: /el reporte del mes/i })).toBeInTheDocument()
})

it('says when the password is wrong', async () => {
  const { user } = renderApp('/login', { loggedIn: false })
  await user.type(await screen.findByLabelText('Correo'), 'analista@ejemplo.com')
  await user.type(screen.getByLabelText('Contraseña'), 'mala')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('El correo o la contraseña no son correctos.')
})

it('opens the month after logging in', async () => {
  const { user } = renderApp('/login', { loggedIn: false })
  await user.type(await screen.findByLabelText('Correo'), 'analista@ejemplo.com')
  await user.type(screen.getByLabelText('Contraseña'), 'corte-demo')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByRole('heading', { name: 'Noviembre 2026' })).toBeInTheDocument()
})
