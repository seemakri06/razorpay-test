export type PaymentLinkStatus =
  | 'active'
  | 'partially_paid'
  | 'paid'
  | 'expired'
  | 'cancelled'

export interface PaymentLink {
  id: string
  reference_id: string
  description: string
  amount: number
  amountPaid: number
  allowPartialPayments: boolean
  minFirstPayment: number | null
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
  allowPartialPayments: boolean
  minFirstPayment: number | null
  customer_name: string
  customer_email: string
  expires_at: string
}
