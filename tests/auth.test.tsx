import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, it } from 'vitest'
import { renderApp } from './renderApp'
import { server } from './setup'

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

it('closes the session', async () => {
  const { user } = renderApp('/ajustes')
  await user.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))
  expect(await screen.findByLabelText('Correo')).toBeInTheDocument()
})

it('says when the session could not be closed', async () => {
  server.use(http.post('*/api/v1/auth/logout', () => new HttpResponse(null, { status: 500 })))
  const { user } = renderApp('/ajustes')
  await user.click(await screen.findByRole('button', { name: 'Cerrar sesión' }))
  expect(await screen.findByText(/No se cerró la sesión/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeEnabled()
})
