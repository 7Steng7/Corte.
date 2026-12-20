import { describe, expect, it } from 'vitest'
import { formatDelta, formatValue, meetsTarget, periodLabel } from '@/shared/lib/format'

describe('formatValue', () => {
  it('writes numbers the Colombian way', () => {
    expect(formatValue(12480, 'integer')).toBe('12.480')
    expect(formatValue(91.4, 'percent')).toBe('91,4 %')
    expect(formatValue(2.6, 'days')).toBe('2,6 días')
    expect(formatValue(18900, 'currency')).toBe('$18.900')
  })
})

describe('formatDelta', () => {
  it('uses percentage points for percentages', () => {
    expect(formatDelta(91.4, 93.2, 'percent', 'absolute', 'higher')).toEqual({ text: '−1,8 pp', direction: 'down', good: false })
  })
  it('uses a relative change when the metric asks for it', () => {
    expect(formatDelta(12480, 11752, 'integer', 'relative', 'higher')).toEqual({ text: '+6,2 %', direction: 'up', good: true })
  })
  it('reads "lower is better" metrics', () => {
    expect(formatDelta(37, 22, 'integer', 'absolute', 'lower')).toEqual({ text: '+15', direction: 'up', good: false })
    expect(formatDelta(2.3, 2.6, 'days', 'absolute', 'lower')?.good).toBe(true)
  })
})

it('calculates changes and targets from the numbers people see', () => {
  expect(formatDelta(87.553, 91.345, 'percent', 'absolute', 'higher')?.text).toBe('−3,7 pp')
  expect(formatDelta(3.04, 2.96, 'days', 'absolute', 'lower')?.direction).toBe('flat')
  expect(meetsTarget(3.04, 3, 'lower', 'days')).toBe(true)
})

describe('without data', () => {
  it('shows a dash and no change', () => {
    expect(formatValue(null, 'percent')).toBe('—')
    expect(formatDelta(5, null, 'integer', 'relative', 'higher')).toBeNull()
    expect(formatDelta(null, 5, 'integer', 'relative', 'higher')).toBeNull()
    expect(meetsTarget(null, 95, 'higher', 'percent')).toBe(true)
  })
  it('does not divide by a previous month in zero', () => {
    expect(formatDelta(5, 0, 'integer', 'relative', 'higher')?.text).toBe('+5')
  })
})

describe('meetsTarget', () => {
  it('compares in the direction the metric wants', () => {
    expect(meetsTarget(91.4, 95, 'higher', 'percent')).toBe(false)
    expect(meetsTarget(20, 20, 'lower', 'integer')).toBe(true)
    expect(meetsTarget(5, null, 'lower', 'integer')).toBe(true)
  })
})

it('names the period', () => {
  expect(periodLabel('2026-11')).toBe('Noviembre 2026')
})
