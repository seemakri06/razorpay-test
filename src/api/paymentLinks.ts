import {
  derivePaymentLinkStatus,
  isCancellableStatus,
  recordPayment as applyPayment,
  validatePartialPaymentSettings,
} from '../features/payment-links/domain'
import type {
  NewPaymentLink,
  PaymentLink,
  PaymentLinkStatus,
} from '../features/payment-links/types'
import {
  persistPaymentLinks,
  readPaymentLinksFromStorage,
} from './paymentLinkStorage'

const FAILURE_RATE = 0.05
const REQUEST_LATENCY_MS = 320

function daysFromNow(offset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString()
}

const seedPaymentLinks: PaymentLink[] = [
  {
    id: 'plink_1001',
    reference_id: 'order_2026_0142',
    description: 'Website redesign — advance',
    amount: 4500000,
    amountPaid: 0,
    allowPartialPayments: true,
    minFirstPayment: 100000,
    status: 'active',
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
    amountPaid: 1250000,
    allowPartialPayments: false,
    minFirstPayment: null,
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
    amountPaid: 0,
    allowPartialPayments: false,
    minFirstPayment: null,
    status: 'active',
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
    amountPaid: 0,
    allowPartialPayments: false,
    minFirstPayment: null,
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
    amountPaid: 1800000,
    allowPartialPayments: false,
    minFirstPayment: null,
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
    amountPaid: 0,
    allowPartialPayments: false,
    minFirstPayment: null,
    status: 'cancelled',
    customer_name: 'Diya Nair',
    customer_email: 'diya.nair@example.com',
    created_at: daysFromNow(-18),
    expires_at: daysFromNow(-11),
    short_url: 'https://rzp.io/i/demo1006',
  },
]

let paymentLinks: PaymentLink[] | null = null

async function request<T>(operation: () => T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, REQUEST_LATENCY_MS))

  if (Math.random() < FAILURE_RATE) {
    throw new Error('The mock payment service is temporarily unavailable.')
  }

  return operation()
}

function getPaymentLinks(): PaymentLink[] {
  if (paymentLinks !== null) {
    return paymentLinks
  }

  try {
    paymentLinks = readPaymentLinksFromStorage(window.localStorage, seedPaymentLinks)
  } catch (error) {
    console.warn('Payment link storage is unavailable; using demo seed data.', error)
    paymentLinks = seedPaymentLinks.map((link) => ({ ...link }))
  }

  return paymentLinks
}

function savePaymentLinks(updatedLinks: PaymentLink[]): void {
  try {
    persistPaymentLinks(window.localStorage, updatedLinks)
  } catch (error) {
    throw error instanceof Error
      ? error
      : new Error('Payment links could not be saved to local storage.')
  }
}

export function listPaymentLinks(): Promise<PaymentLink[]> {
  return request(() => {
    const refreshed = getPaymentLinks().map((link) => ({
      ...link,
      status: derivePaymentLinkStatus(link),
    }))
    paymentLinks = refreshed
    return refreshed.map((link) => ({ ...link }))
  })
}

export function createPaymentLink(input: NewPaymentLink): Promise<PaymentLink> {
  return request(() => {
    if (!input.reference_id.trim()) {
      throw new Error('A reference ID is required.')
    }

    if (!Number.isSafeInteger(input.amount) || input.amount <= 0) {
      throw new Error('Amount must be a positive integer in paise.')
    }

    const partialPaymentError = validatePartialPaymentSettings(
      input.amount,
      input.allowPartialPayments,
      input.minFirstPayment,
    )

    if (partialPaymentError) {
      throw new Error(partialPaymentError)
    }

    const normalizedInput: NewPaymentLink = {
      ...input,
      minFirstPayment: input.allowPartialPayments ? input.minFirstPayment : null,
    }

    const existing = getPaymentLinks().find(
      (link) => link.reference_id === input.reference_id,
    )

    if (existing) {
      const isSameRequest =
        existing.description === normalizedInput.description &&
        existing.amount === normalizedInput.amount &&
        existing.customer_name === normalizedInput.customer_name &&
        existing.customer_email === normalizedInput.customer_email &&
        existing.expires_at === normalizedInput.expires_at &&
        existing.allowPartialPayments === normalizedInput.allowPartialPayments &&
        existing.minFirstPayment === normalizedInput.minFirstPayment

      if (!isSameRequest) {
        throw new Error('This reference ID has already been used for a different payment link.')
      }

      return { ...existing }
    }

    const shortId = crypto.randomUUID().replaceAll('-', '').slice(0, 10)
    const created: PaymentLink = {
      ...normalizedInput,
      id: `plink_${crypto.randomUUID().replaceAll('-', '').slice(0, 12)}`,
      amountPaid: 0,
      status: 'active',
      created_at: new Date().toISOString(),
      short_url: `https://rzp.io/i/${shortId}`,
    }
    const updatedLinks = [created, ...getPaymentLinks()]

    savePaymentLinks(updatedLinks)
    paymentLinks = updatedLinks
    return { ...created }
  })
}

export function cancelPaymentLink(id: string): Promise<PaymentLink> {
  return request(() => {
    const currentLinks = getPaymentLinks()
    const index = currentLinks.findIndex((link) => link.id === id)

    if (index === -1) {
      throw new Error('Payment link was not found.')
    }

    const current = {
      ...currentLinks[index],
      status: derivePaymentLinkStatus(currentLinks[index]),
    }

    if (!isCancellableStatus(current.status)) {
      throw new Error(
        `Payment link with status ${current.status.replace('_', ' ')} cannot be cancelled.`,
      )
    }

    const cancelled: PaymentLink = { ...current, status: 'cancelled' }
    const updatedLinks = currentLinks.map((link) => (link.id === id ? cancelled : link))

    savePaymentLinks(updatedLinks)
    paymentLinks = updatedLinks
    return { ...cancelled }
  })
}

export function recordPayment(id: string, amount: number): Promise<PaymentLink> {
  return request(() => {
    const currentLinks = getPaymentLinks()
    const current = currentLinks.find((link) => link.id === id)

    if (!current) {
      throw new Error('Payment link was not found.')
    }

    const updated = applyPayment(
      { ...current, status: derivePaymentLinkStatus(current) },
      amount,
    )
    const updatedLinks = currentLinks.map((link) => (link.id === id ? updated : link))

    savePaymentLinks(updatedLinks)
    paymentLinks = updatedLinks
    return { ...updated }
  })
}

const statusLabels: Record<PaymentLinkStatus, string> = {
  active: 'Active',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  expired: 'Expired',
  cancelled: 'Cancelled',
}

export function getStatusLabel(status: PaymentLinkStatus): string {
  return statusLabels[status]
}
