import { describe, expect, it, vi } from 'vitest'
import { readPaymentLinksFromStorage } from './paymentLinkStorage'
import type { PaymentLink } from '../features/payment-links/types'

const seedLink: PaymentLink = {
  id: 'seed_1',
  reference_id: 'seed_ref',
  description: 'Seed payment',
  amount: 10000,
  amountPaid: 0,
  allowPartialPayments: false,
  minFirstPayment: null,
  status: 'active',
  customer_name: '',
  customer_email: '',
  created_at: '2026-11-01T00:00:00.000Z',
  expires_at: '2026-12-01T00:00:00.000Z',
  short_url: '',
}

function storageWith(value: string | null) {
  return {
    getItem: vi.fn(() => value),
  }
}

describe('payment link local storage compatibility', () => {
  it('recovers to seeds for empty or corrupted stored data', () => {
    expect(readPaymentLinksFromStorage(storageWith(null), [seedLink])).toEqual([seedLink])
    expect(readPaymentLinksFromStorage(storageWith('{broken'), [seedLink])).toEqual([seedLink])
    expect(readPaymentLinksFromStorage(storageWith('{"links":[]}'), [seedLink])).toEqual([seedLink])
  })

  it('preserves an explicitly stored empty list', () => {
    expect(readPaymentLinksFromStorage(storageWith('[]'), [seedLink])).toEqual([])
  })

  it('migrates legacy created/paid links and defaults new payment fields', () => {
    const legacy = [
      {
        id: 'legacy_active',
        reference_id: 'legacy_ref_1',
        description: 'Legacy active link',
        amount: 10000,
        status: 'created',
        customer_name: 'Legacy customer',
        customer_email: 'legacy@example.com',
        created_at: '2026-11-01T00:00:00.000Z',
        expires_at: '2026-12-01T00:00:00.000Z',
        short_url: 'https://rzp.io/i/legacy',
      },
      {
        id: 'legacy_paid',
        reference_id: 'legacy_ref_2',
        description: 'Legacy paid link',
        amount: 15000,
        status: 'paid',
        customer_name: '',
        customer_email: '',
        created_at: '2026-11-01T00:00:00.000Z',
        expires_at: '2026-11-02T00:00:00.000Z',
        short_url: '',
      },
    ]

    const [active, paid] = readPaymentLinksFromStorage(
      storageWith(JSON.stringify(legacy)),
      [seedLink],
      Date.parse('2026-11-28T00:00:00.000Z'),
    )

    expect(active).toMatchObject({
      amountPaid: 0,
      allowPartialPayments: false,
      minFirstPayment: null,
      status: 'active',
    })
    expect(paid).toMatchObject({ amountPaid: 15000, status: 'paid' })
  })
})
