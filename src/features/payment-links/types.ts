export type PaymentLinkStatus = 'created' | 'paid' | 'expired' | 'cancelled'

export interface PaymentLink {
  id: string
  reference_id: string
  description: string
  amount: number
  status: PaymentLinkStatus
  customer_name: string
  customer_email: string
  created_at: string
  expires_at: string
  short_url: string
}

export interface NewPaymentLink {
  reference_id: string
  description: string
  amount: number
  customer_name: string
  customer_email: string
  expires_at: string
}

export function isCancellableStatus(status: PaymentLinkStatus): boolean {
  return status === 'created'
}
