import type { NewPaymentLink, PaymentLink, PaymentLinkStatus } from '../features/payment-links/types'
import { isCancellableStatus } from '../features/payment-links/types'

const FAILURE_RATE = 0.05
const REQUEST_LATENCY_MS = 320

function daysFromNow(offset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString()
}

const paymentLinks: PaymentLink[] = [
  {
    id: 'plink_1001',
    reference_id: 'order_2026_0142',
    description: 'Website redesign — advance',
    amount: 4500000,
    status: 'created',
    customer_name: 'Aarav Mehta',
    customer_email: 'aarav.mehta@example.com',
    created_at: daysFromNow(-1),
    expires_at: daysFromNow(6),
    short_url: 'https://rzp.io/i/demo1001',
  },
  {
    id: 'plink_1002',
    reference_id: 'order_2026_0138',
    description: 'Annual subscription',
    amount: 1250000,
    status: 'paid',
    customer_name: 'Mira Shah',
    customer_email: 'mira.shah@example.com',
    created_at: daysFromNow(-2),
    expires_at: daysFromNow(5),
    short_url: 'https://rzp.io/i/demo1002',
  },
  {
    id: 'plink_1003',
    reference_id: 'order_2026_0134',
    description: 'Consulting — discovery session',
    amount: 850000,
    status: 'created',
    customer_name: 'Ishaan Rao',
    customer_email: 'ishaan.rao@example.com',
    created_at: daysFromNow(-3),
    expires_at: daysFromNow(4),
    short_url: 'https://rzp.io/i/demo1003',
  },
  {
    id: 'plink_1004',
    reference_id: 'order_2026_0129',
    description: 'Brand identity package',
    amount: 2750000,
    status: 'expired',
    customer_name: 'Ananya Iyer',
    customer_email: 'ananya.iyer@example.com',
    created_at: daysFromNow(-12),
    expires_at: daysFromNow(-5),
    short_url: 'https://rzp.io/i/demo1004',
  },
  {
    id: 'plink_1005',
    reference_id: 'order_2026_0126',
    description: 'Product photography',
    amount: 1800000,
    status: 'paid',
    customer_name: 'Kabir Khanna',
    customer_email: 'kabir.khanna@example.com',
    created_at: daysFromNow(-15),
    expires_at: daysFromNow(-8),
    short_url: 'https://rzp.io/i/demo1005',
  },
  {
    id: 'plink_1006',
    reference_id: 'order_2026_0121',
    description: 'Social media retainer',
    amount: 3200000,
    status: 'cancelled',
    customer_name: 'Diya Nair',
    customer_email: 'diya.nair@example.com',
    created_at: daysFromNow(-18),
    expires_at: daysFromNow(-11),
    short_url: 'https://rzp.io/i/demo1006',
  },
]

async function request<T>(operation: () => T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, REQUEST_LATENCY_MS))

  if (Math.random() < FAILURE_RATE) {
    throw new Error('The mock payment service is temporarily unavailable.')
  }

  return operation()
}

export function listPaymentLinks(): Promise<PaymentLink[]> {
  return request(() => paymentLinks.map((link) => ({ ...link })))
}

export function createPaymentLink(input: NewPaymentLink): Promise<PaymentLink> {
  return request(() => {
    if (!input.reference_id.trim()) {
      throw new Error('A reference ID is required.')
    }

    if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
      throw new Error('Amount must be a positive integer in paise.')
    }

    const existing = paymentLinks.find((link) => link.reference_id === input.reference_id)

    if (existing) {
      const isSameRequest =
        existing.description === input.description &&
        existing.amount === input.amount &&
        existing.customer_name === input.customer_name &&
        existing.customer_email === input.customer_email &&
        existing.expires_at === input.expires_at

      if (!isSameRequest) {
        throw new Error('This reference ID has already been used for a different payment link.')
      }

      return { ...existing }
    }

    const shortId = crypto.randomUUID().replaceAll('-', '').slice(0, 10)
    const created: PaymentLink = {
      ...input,
      id: `plink_${crypto.randomUUID().replaceAll('-', '').slice(0, 12)}`,
      status: 'created',
      created_at: new Date().toISOString(),
      short_url: `https://rzp.io/i/${shortId}`,
    }

    paymentLinks.unshift(created)
    return { ...created }
  })
}

export function cancelPaymentLink(id: string): Promise<PaymentLink> {
  return request(() => {
    const index = paymentLinks.findIndex((link) => link.id === id)

    if (index === -1) {
      throw new Error('Payment link was not found.')
    }

    const paymentLink = paymentLinks[index]

    if (!isCancellableStatus(paymentLink.status)) {
      throw new Error(`A ${paymentLink.status} payment link cannot be cancelled.`)
    }

    const cancelled: PaymentLink = { ...paymentLink, status: 'cancelled' }
    paymentLinks[index] = cancelled
    return { ...cancelled }
  })
}

export function getStatusLabel(status: PaymentLinkStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1)
}
