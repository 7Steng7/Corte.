import { expect, it } from 'vitest'
import { splitFigures } from '@/features/reports/figures'

it('splits a paragraph around the numbers it writes', () => {
  const pieces = splitFigures('Bajaron a 91,4 %, 3,6 puntos bajo la meta y 21 de 12.480.', [
    { text: '91,4 %', matches: true, expected: null },
    { text: '21', matches: false, expected: 'No' },
  ])
  const numbers = pieces.filter((p) => 'figure' in p)
  expect(numbers.map((p) => p.text)).toEqual(['91,4 %', '3,6', '21', '12.480'])
  expect(numbers.map((p) => ('figure' in p ? p.figure?.matches : undefined))).toEqual([true, undefined, false, undefined])
  expect(pieces.map((p) => p.text).join('')).toBe('Bajaron a 91,4 %, 3,6 puntos bajo la meta y 21 de 12.480.')
})
