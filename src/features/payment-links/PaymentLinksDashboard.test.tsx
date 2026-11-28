import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cancelPaymentLink,
  createPaymentLink,
  listPaymentLinks,
} from '../../api/paymentLinks'
import type { PaymentLink } from './types'
import { PaymentLinksDashboard } from './PaymentLinksDashboard'

vi.mock('../../api/paymentLinks', () => ({
  cancelPaymentLink: vi.fn(),
  createPaymentLink: vi.fn(),
  getStatusLabel: (status: string) => status.charAt(0).toUpperCase() + status.slice(1),
  listPaymentLinks: vi.fn(),
}))

const links: PaymentLink[] = [
  {
    id: 'plink_test_1',
    reference_id: 'order-pending',
    description: 'Website setup',
    amount: 125050,
    amountPaid: 0,
    allowPartialPayments: true,
    minFirstPayment: 5000,
    status: 'active',
    customer_name: 'Nina Shah',
    customer_email: 'nina@example.com',
    created_at: '2026-04-10T10:00:00.000Z',
    expires_at: '2026-04-17T10:00:00.000Z',
    short_url: 'https://rzp.io/i/demo1',
  },
  {
    id: 'plink_test_2',
    reference_id: 'order-paid',
    description: 'Annual plan',
    amount: 890000,
    amountPaid: 890000,
    allowPartialPayments: false,
    minFirstPayment: null,
    status: 'paid',
    customer_name: 'Arjun Rao',
    customer_email: 'arjun@example.com',
    created_at: '2026-04-09T10:00:00.000Z',
    expires_at: '2026-04-16T10:00:00.000Z',
    short_url: 'https://rzp.io/i/demo2',
  },
]

describe('PaymentLinksDashboard', () => {
  beforeEach(() => {
    vi.mocked(listPaymentLinks).mockResolvedValue(links)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('filters by status and searches reference IDs', async () => {
    render(<PaymentLinksDashboard />)

    expect(await screen.findByText('Website setup')).toBeTruthy()
    expect(screen.getByText('Annual plan')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Filter by status'), {
      target: { value: 'active' },
    })

    expect(screen.getByText('Website setup')).toBeTruthy()
    expect(screen.queryByText('Annual plan')).toBeNull()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search payment links' }), {
      target: { value: 'order-pending' },
    })

    expect(screen.getByText('Website setup')).toBeTruthy()
    expect(screen.queryByText('No matching payment links')).toBeNull()
    expect(vi.mocked(createPaymentLink)).not.toHaveBeenCalled()
    expect(vi.mocked(cancelPaymentLink)).not.toHaveBeenCalled()
  })

  it('only offers actions for active links', async () => {
    render(<PaymentLinksDashboard />)

    await screen.findByText('Annual plan')

    expect(screen.getByRole('button', { name: 'Cancel Website setup' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Cancel Annual plan' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Record payment for Website setup' }),
    ).toBeTruthy()
    expect(
      screen.queryByRole('button', { name: 'Record payment for Annual plan' }),
    ).toBeNull()
  })

  it('shows a retry action when the list request fails', async () => {
    vi.mocked(listPaymentLinks)
      .mockRejectedValueOnce(new Error('Temporary service issue'))
      .mockResolvedValueOnce(links)

    render(<PaymentLinksDashboard />)

    expect(await screen.findByText('We couldn’t load your payment links')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Website setup')).toBeTruthy()
  })
})
