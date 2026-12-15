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
    expect(formatDelta(2.3, 2.6, 'days', 'absolute', 'lower').good).toBe(true)
  })
})

describe('meetsTarget', () => {
  it('compares in the direction the metric wants', () => {
    expect(meetsTarget(91.4, 95, 'higher')).toBe(false)
    expect(meetsTarget(20, 20, 'lower')).toBe(true)
    expect(meetsTarget(5, null, 'lower')).toBe(true)
  })
})

it('names the period', () => {
  expect(periodLabel('2026-11')).toBe('Noviembre 2026')
})
