import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  cancelPaymentLink,
  createPaymentLink,
  listPaymentLinks,
  recordPayment,
} from './paymentLinks'

describe('mock payment links API', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('uses reference IDs as idempotency keys and prevents cancellation after payment', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99)
    const input = {
      reference_id: `test_${crypto.randomUUID()}`,
      description: 'API test link',
      amount: 12550,
      allowPartialPayments: true,
      minFirstPayment: 5000,
      customer_name: 'Test customer',
      customer_email: 'test@example.com',
      expires_at: '2026-12-10T00:00:00.000Z',
    }

    const first = await createPaymentLink(input)
    const duplicate = await createPaymentLink(input)

    expect(duplicate.id).toBe(first.id)
    const partiallyPaid = await recordPayment(first.id, 5000)
    expect(partiallyPaid).toMatchObject({ amountPaid: 5000, status: 'partially_paid' })
    expect(
      (await listPaymentLinks()).filter((link) => link.reference_id === input.reference_id),
    ).toHaveLength(1)

    const savedLinks = localStorage.getItem('paydesk.payment-links')
    expect(savedLinks).toContain('"amountPaid":5000')

    const cancelled = await cancelPaymentLink(first.id)
    expect(cancelled.status).toBe('cancelled')
    await expect(cancelPaymentLink('plink_1002')).rejects.toThrow(
      'Payment link with status paid cannot be cancelled.',
    )
    await expect(cancelPaymentLink('plink_1004')).rejects.toThrow(
      'Payment link with status expired cannot be cancelled.',
    )
  })
})
