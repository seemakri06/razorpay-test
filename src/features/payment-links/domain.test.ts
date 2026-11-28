import { describe, expect, it } from 'vitest'
import {
  derivePaymentLinkStatus,
  getAmountDue,
  recordPayment,
  validatePartialPaymentSettings,
  validatePaymentAmount,
} from './domain'
import type { PaymentLink } from './types'

const now = Date.parse('2026-11-28T00:00:00.000Z')

function makeLink(overrides: Partial<PaymentLink> = {}): PaymentLink {
  return {
    id: 'plink_domain_test',
    reference_id: 'domain_test',
    description: 'Domain test payment',
    amount: 10000,
    amountPaid: 0,
    allowPartialPayments: true,
    minFirstPayment: 2500,
    status: 'active',
    customer_name: '',
    customer_email: '',
    created_at: '2026-11-20T00:00:00.000Z',
    expires_at: '2026-12-10T00:00:00.000Z',
    short_url: 'https://rzp.io/i/domain',
    ...overrides,
  }
}

describe('partial payment creation validation', () => {
  it('requires a positive minimum no greater than the link amount when enabled', () => {
    expect(validatePartialPaymentSettings(10000, true, null)).toBe(
      'Enter a minimum first payment.',
    )
    expect(validatePartialPaymentSettings(10000, true, 0)).toContain('greater than')
    expect(validatePartialPaymentSettings(10000, true, 10001)).toContain('cannot exceed')
    expect(validatePartialPaymentSettings(10000, true, 2500)).toBeNull()
  })

  it('does not require a minimum when partial payments are disabled', () => {
    expect(validatePartialPaymentSettings(10000, false, null)).toBeNull()
  })
})

describe('payment link status derivation', () => {
  it('keeps fully paid links paid even after their expiry timestamp', () => {
    expect(
      derivePaymentLinkStatus(
        makeLink({ amountPaid: 10000, expires_at: '2026-11-27T00:00:00.000Z' }),
        now,
      ),
    ).toBe('paid')
    expect(derivePaymentLinkStatus(makeLink({ amountPaid: 10001 }), now)).toBe('paid')
  })

  it.each([
    ['active', 0],
    ['partially_paid', 2000],
  ] as const)('expires an unpaid %s link after expiry', (status, amountPaid) => {
    expect(
      derivePaymentLinkStatus(
        makeLink({
          amountPaid,
          status,
          expires_at: '2026-11-27T00:00:00.000Z',
        }),
        now,
      ),
    ).toBe('expired')
  })

  it('derives active and partially paid states before expiry', () => {
    expect(derivePaymentLinkStatus(makeLink(), now)).toBe('active')
    expect(derivePaymentLinkStatus(makeLink({ amountPaid: 1 }), now)).toBe('partially_paid')
    expect(getAmountDue(makeLink({ amountPaid: 2500 }))).toBe(7500)
  })
})

describe('payment recording', () => {
  it('enforces the first-payment minimum and the remaining-balance limit', () => {
    const link = makeLink()

    expect(validatePaymentAmount(link, 2499, now)).toContain('minimum first payment')
    expect(validatePaymentAmount(link, 10001, now)).toContain('amount due')
    expect(validatePaymentAmount(link, 2500, now)).toBeNull()
  })

  it('allows only the full balance when partial payments are disabled', () => {
    const link = makeLink({ allowPartialPayments: false, minFirstPayment: null })

    expect(validatePaymentAmount(link, 5000, now)).toContain('full amount due')
    expect(validatePaymentAmount(link, 10000, now)).toBeNull()
    expect(recordPayment(link, 10000, now)).toMatchObject({
      amountPaid: 10000,
      status: 'paid',
    })
  })

  it('records integer minor units and transitions to paid on the exact final payment', () => {
    const first = recordPayment(makeLink(), 2500, now)
    expect(first.amountPaid).toBe(2500)
    expect(getAmountDue(first)).toBe(7500)
    expect(first.status).toBe('partially_paid')

    const final = recordPayment(first, 7500, now)
    expect(final.amountPaid).toBe(final.amount)
    expect(final.status).toBe('paid')
  })

  it('rejects payments after a link expires', () => {
    const expired = makeLink({ expires_at: '2026-11-27T00:00:00.000Z' })
    expect(validatePaymentAmount(expired, 2500, now)).toContain('expired')
  })
})
