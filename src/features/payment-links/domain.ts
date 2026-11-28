import { parseRupeesToPaise } from '../../lib/money'
import type { PaymentLink, PaymentLinkStatus } from './types'

export function getAmountDue(paymentLink: Pick<PaymentLink, 'amount' | 'amountPaid'>): number {
  return paymentLink.amount - paymentLink.amountPaid
}

export function derivePaymentLinkStatus(
  paymentLink: Pick<PaymentLink, 'amount' | 'amountPaid' | 'expires_at' | 'status'>,
  now = Date.now(),
): PaymentLinkStatus {
  if (paymentLink.amountPaid >= paymentLink.amount) {
    return 'paid'
  }

  if (paymentLink.status === 'cancelled') {
    return 'cancelled'
  }

  const expiresAt = Date.parse(paymentLink.expires_at)

  if (Number.isFinite(expiresAt) && expiresAt <= now) {
    return 'expired'
  }

  return paymentLink.amountPaid > 0 ? 'partially_paid' : 'active'
}

export function isCancellableStatus(status: PaymentLinkStatus): boolean {
  return status === 'active' || status === 'partially_paid'
}

export function validatePartialPaymentSettings(
  amount: number | null,
  allowPartialPayments: boolean,
  minFirstPayment: number | null,
): string | null {
  if (!allowPartialPayments) {
    return null
  }

  if (minFirstPayment === null) {
    return 'Enter a minimum first payment.'
  }

  if (!Number.isSafeInteger(minFirstPayment) || minFirstPayment <= 0) {
    return 'Minimum first payment must be greater than ₹0.00.'
  }

  if (amount === null) {
    return 'Enter a valid link amount first.'
  }

  if (minFirstPayment > amount) {
    return 'Minimum first payment cannot exceed the link amount.'
  }

  return null
}

export function validatePaymentAmount(
  paymentLink: PaymentLink,
  paymentAmount: number | null,
  now = Date.now(),
): string | null {
  const status = derivePaymentLinkStatus(paymentLink, now)

  if (!isCancellableStatus(status)) {
    return `${status.replace('_', ' ')} payment links cannot accept payments.`
  }

  if (paymentAmount === null || !Number.isSafeInteger(paymentAmount) || paymentAmount <= 0) {
    return 'Enter a payment amount greater than ₹0.00.'
  }

  const amountDue = getAmountDue(paymentLink)

  if (paymentAmount > amountDue) {
    return 'Payment cannot exceed the amount due.'
  }

  if (!paymentLink.allowPartialPayments && paymentAmount !== amountDue) {
    return 'This link requires payment of the full amount due.'
  }

  if (paymentLink.allowPartialPayments && paymentLink.amountPaid === 0) {
    const minimum = paymentLink.minFirstPayment

    if (minimum === null || minimum <= 0) {
      return 'This link has an invalid minimum first payment.'
    }

    if (amountDue < minimum && paymentAmount !== amountDue) {
      return 'Pay the full remaining amount because it is below the minimum first payment.'
    }

    if (paymentAmount < minimum) {
      return 'Payment is below the minimum first payment.'
    }
  }

  return null
}

export function recordPayment(
  paymentLink: PaymentLink,
  paymentAmount: number,
  now = Date.now(),
): PaymentLink {
  const validationError = validatePaymentAmount(paymentLink, paymentAmount, now)

  if (validationError) {
    throw new Error(validationError)
  }

  const updated: PaymentLink = {
    ...paymentLink,
    amountPaid: paymentLink.amountPaid + paymentAmount,
  }

  return {
    ...updated,
    status: derivePaymentLinkStatus(updated, now),
  }
}

export function validatePaymentAmountInput(
  paymentLink: PaymentLink,
  input: string,
  now = Date.now(),
): string | null {
  return validatePaymentAmount(paymentLink, parseRupeesToPaise(input), now)
}
