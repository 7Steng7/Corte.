import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { renderApp } from './renderApp'

it('answers in the words of the approved question it understood', async () => {
  const { user } = renderApp('/preguntas')
  await user.type(await screen.findByLabelText('Pregunta'), '¿En qué parte del país estamos fallando con las entregas?')
  await user.click(screen.getByRole('button', { name: 'Preguntar' }))
  expect(await screen.findByText('¿Qué región tiene el menor % de entregas a tiempo?', { selector: 'span' })).toBeInTheDocument()
  expect(screen.getByText(/La región Caribe/)).toBeInTheDocument()
})

it('does not answer without a metric behind it', async () => {
  const { user } = renderApp('/preguntas')
  await user.type(await screen.findByLabelText('Pregunta'), '¿Cuánto vendimos el año pasado?')
  await user.click(screen.getByRole('button', { name: 'Preguntar' }))
  expect(await screen.findByRole('link', { name: 'Crear métrica' })).toBeInTheDocument()
})

it('answers a suggested question only after it is approved', async () => {
  const { user } = renderApp('/preguntas')
  const bank = await screen.findByRole('complementary', { name: 'Banco de preguntas' })
  const suggestion = (await within(bank).findByText('¿Qué bodega tuvo más quiebres de stock este mes?')).closest('li')!
  await user.click(within(suggestion).getByRole('button', { name: 'Aprobar' }))
  await user.type(screen.getByLabelText('Pregunta'), '¿Dónde nos quedamos sin inventario?')
  await user.click(screen.getByRole('button', { name: 'Preguntar' }))
  expect(await screen.findByText(/Barranquilla tuvo 21/)).toBeInTheDocument()
})

it('asks the question typed on the home screen', async () => {
  renderApp('/preguntas?q=%C2%BFCu%C3%A1ntos%20pedidos%20despachamos%3F')
  expect(await screen.findByText(/se despacharon 12.480 pedidos/)).toBeInTheDocument()
})
