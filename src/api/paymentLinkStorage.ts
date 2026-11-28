import { derivePaymentLinkStatus } from '../features/payment-links/domain'
import type { PaymentLink, PaymentLinkStatus } from '../features/payment-links/types'

type LinkStorage = Pick<Storage, 'getItem' | 'setItem'>

export const PAYMENT_LINKS_STORAGE_KEY = 'paydesk.payment-links'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isSafeAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function readStatus(value: unknown): PaymentLinkStatus | null {
  if (value === 'created') return 'active'
  if (
    value === 'active' ||
    value === 'partially_paid' ||
    value === 'paid' ||
    value === 'expired' ||
    value === 'cancelled'
  ) {
    return value
  }

  return null
}

export function normalizeStoredPaymentLinks(
  stored: unknown,
  now = Date.now(),
): PaymentLink[] | null {
  if (!Array.isArray(stored)) {
    return null
  }

  const normalized: PaymentLink[] = []

  for (const value of stored) {
    if (!isRecord(value)) {
      return null
    }

    const status = readStatus(value.status)
    const amount = value.amount
    const amountPaid =
      value.amountPaid === undefined && value.status === 'paid'
        ? amount
        : value.amountPaid === undefined
          ? 0
          : value.amountPaid
    const allowPartialPayments =
      typeof value.allowPartialPayments === 'boolean' ? value.allowPartialPayments : false
    const minFirstPayment =
      typeof value.minFirstPayment === 'number' ? value.minFirstPayment : null
    const expiresAt = value.expires_at

    if (
      typeof value.id !== 'string' ||
      typeof value.reference_id !== 'string' ||
      typeof value.description !== 'string' ||
      !isSafeAmount(amount) ||
      amount === 0 ||
      !isSafeAmount(amountPaid) ||
      amountPaid > amount ||
      status === null ||
      typeof expiresAt !== 'string' ||
      !Number.isFinite(Date.parse(expiresAt)) ||
      (typeof value.created_at !== 'string') ||
      (allowPartialPayments &&
        (minFirstPayment === null ||
          !Number.isSafeInteger(minFirstPayment) ||
          minFirstPayment <= 0 ||
          minFirstPayment > amount))
    ) {
      return null
    }

    const paymentLink: PaymentLink = {
      id: value.id,
      reference_id: value.reference_id,
      description: value.description,
      amount,
      amountPaid,
      allowPartialPayments,
      minFirstPayment: allowPartialPayments ? minFirstPayment : null,
      status,
      customer_name: typeof value.customer_name === 'string' ? value.customer_name : '',
      customer_email: typeof value.customer_email === 'string' ? value.customer_email : '',
      created_at: value.created_at,
      expires_at: expiresAt,
      short_url: typeof value.short_url === 'string' ? value.short_url : '',
    }

    paymentLink.status = derivePaymentLinkStatus(paymentLink, now)
    normalized.push(paymentLink)
  }

  return normalized
}

export function readPaymentLinksFromStorage(
  storage: Pick<LinkStorage, 'getItem'>,
  fallback: PaymentLink[],
  now = Date.now(),
): PaymentLink[] {
  const serialized = storage.getItem(PAYMENT_LINKS_STORAGE_KEY)

  if (serialized === null) {
    return fallback.map((link) => ({ ...link }))
  }

  try {
    const parsed: unknown = JSON.parse(serialized)
    const normalized = normalizeStoredPaymentLinks(parsed, now)

    if (normalized !== null) {
      return normalized
    }
  } catch (error) {
    console.warn('Stored payment links are unreadable; using demo seed data.', error)
  }

  console.warn('Stored payment links are invalid; using demo seed data.')
  return fallback.map((link) => ({ ...link }))
}

export function persistPaymentLinks(
  storage: Pick<LinkStorage, 'setItem'>,
  links: PaymentLink[],
): void {
  try {
    storage.setItem(PAYMENT_LINKS_STORAGE_KEY, JSON.stringify(links))
  } catch (error) {
    throw new Error('Payment links could not be saved to local storage.', { cause: error })
  }
}
