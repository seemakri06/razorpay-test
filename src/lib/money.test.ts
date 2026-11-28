import { describe, expect, it } from 'vitest'
import { formatPaiseAsInr, parseRupeesToPaise } from './money'

describe('parseRupeesToPaise', () => {
  it.each([
    ['0', 0],
    ['1', 100],
    ['1.2', 120],
    ['123456.78', 12345678],
    ['  0.05  ', 5],
  ])('converts %s to integer paise', (amount, expected) => {
    expect(parseRupeesToPaise(amount)).toBe(expected)
  })

  it.each(['', '-1', '1.234', '1,000', '1.', '₹10', '90071992547410'])(
    'rejects invalid or unsafe amount %s',
    (amount) => {
      expect(parseRupeesToPaise(amount)).toBeNull()
    },
  )
})

describe('formatPaiseAsInr', () => {
  it('formats Indian digit groups and two paise digits', () => {
    expect(formatPaiseAsInr(12345678)).toBe('₹1,23,456.78')
    expect(formatPaiseAsInr(12345678n)).toBe('₹1,23,456.78')
    expect(formatPaiseAsInr(5)).toBe('₹0.05')
  })

  it('rejects invalid paise values', () => {
    expect(() => formatPaiseAsInr(-1)).toThrow(RangeError)
    expect(() => formatPaiseAsInr(1.5)).toThrow(RangeError)
  })
})
