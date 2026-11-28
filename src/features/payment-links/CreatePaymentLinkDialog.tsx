import { useEffect, useRef, useState, type FormEvent } from 'react'
import { parseRupeesToPaise } from '../../lib/money'
import { validatePartialPaymentSettings } from './domain'
import type { NewPaymentLink } from './types'

interface CreatePaymentLinkDialogProps {
  onClose: () => void
  onCreate: (paymentLink: NewPaymentLink) => Promise<void>
}

interface FormValues {
  description: string
  amount: string
  allowPartialPayments: boolean
  minFirstPayment: string
  customer_name: string
  customer_email: string
}

interface FormErrors {
  description?: string
  amount?: string
  minFirstPayment?: string
  customer_email?: string
}

const initialForm: FormValues = {
  description: '',
  amount: '',
  allowPartialPayments: false,
  minFirstPayment: '',
  customer_name: '',
  customer_email: '',
}

function validateForm(form: FormValues): FormErrors {
  const errors: FormErrors = {}
  const amount = parseRupeesToPaise(form.amount)
  const minFirstPayment = parseRupeesToPaise(form.minFirstPayment)

  if (!form.description.trim()) {
    errors.description = 'Enter a short description for this payment.'
  }

  if (amount === null) {
    errors.amount = 'Enter a valid amount with up to two decimal places.'
  } else if (amount < 100) {
    errors.amount = 'The minimum payment amount is ₹1.00.'
  }

  const partialPaymentError = validatePartialPaymentSettings(
    amount,
    form.allowPartialPayments,
    minFirstPayment,
  )

  if (partialPaymentError) {
    errors.minFirstPayment = partialPaymentError
  }

  if (
    form.customer_email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customer_email.trim())
  ) {
    errors.customer_email = 'Enter a valid email address.'
  }

  return errors
}

function createExpiryDate(): string {
  const expiry = new Date()
  expiry.setDate(expiry.getDate() + 7)
  return expiry.toISOString()
}

export function CreatePaymentLinkDialog({
  onClose,
  onCreate,
}: CreatePaymentLinkDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const referenceId = useRef(`ref_${crypto.randomUUID()}`)
  const expiresAt = useRef(createExpiryDate())
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState<FormErrors>({})
  const [attemptedSubmit, setAttemptedSubmit] = useState(false)
  const [pending, setPending] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (dialog && !dialog.open) {
      dialog.showModal()
    }

    return () => {
      if (dialog?.open) {
        dialog.close()
      }
    }
  }, [])

  function updateForm<Field extends keyof FormValues>(field: Field, value: FormValues[Field]) {
    const updated = { ...form, [field]: value }
    setForm(updated)

    if (attemptedSubmit) {
      setErrors(validateForm(updated))
    }

    setSubmitError(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAttemptedSubmit(true)

    const validationErrors = validateForm(form)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    const amount = parseRupeesToPaise(form.amount)
    const minFirstPayment = form.allowPartialPayments
      ? parseRupeesToPaise(form.minFirstPayment)
      : null

    if (amount === null || (form.allowPartialPayments && minFirstPayment === null)) {
      return
    }

    setPending(true)
    setSubmitError(null)

    try {
      await onCreate({
        reference_id: referenceId.current,
        description: form.description.trim(),
        amount,
        allowPartialPayments: form.allowPartialPayments,
        minFirstPayment,
        customer_name: form.customer_name.trim(),
        customer_email: form.customer_email.trim(),
        expires_at: expiresAt.current,
      })
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : 'Unable to create the payment link.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="create-link-title"
      aria-describedby="create-link-description"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose()
      }}
    >
      <header className="modal-header">
        <p className="eyebrow">Payment link</p>
        <h2 className="modal-title" id="create-link-title">Create a payment link</h2>
        <p className="modal-copy" id="create-link-description">
          Share a secure link and let your customer pay at their convenience.
        </p>
      </header>

      <form className="modal-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="form-field">
          <label className="form-label" htmlFor="link-description">Description</label>
          <input
            autoFocus
            className="form-input"
            id="link-description"
            value={form.description}
            onChange={(event) => updateForm('description', event.currentTarget.value)}
            placeholder="e.g. Website design — final payment"
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'description-error' : undefined}
          />
          {errors.description && (
            <p className="field-error" id="description-error">{errors.description}</p>
          )}
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="link-amount">Amount</label>
          <div className="amount-input-wrap">
            <span className="currency-prefix" aria-hidden="true">₹</span>
            <input
              className="form-input amount-input"
              id="link-amount"
              inputMode="decimal"
              value={form.amount}
              onChange={(event) => updateForm('amount', event.currentTarget.value)}
              placeholder="0.00"
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? 'amount-error' : 'amount-help'}
            />
          </div>
          {errors.amount ? (
            <p className="field-error" id="amount-error">{errors.amount}</p>
          ) : (
            <p className="field-help" id="amount-help">Enter an amount in rupees (minimum ₹1.00).</p>
          )}
        </div>

        <div className="partial-payment-option">
          <label className="checkbox-label" htmlFor="allow-partial-payments">
            <input
              id="allow-partial-payments"
              type="checkbox"
              checked={form.allowPartialPayments}
              onChange={(event) => updateForm('allowPartialPayments', event.currentTarget.checked)}
            />
            <span>Allow partial payments</span>
          </label>
          <p className="field-help">Let customers pay the link in multiple payments.</p>
        </div>

        {form.allowPartialPayments && (
          <div className="form-field">
            <label className="form-label" htmlFor="minimum-first-payment">
              Minimum first payment
            </label>
            <div className="amount-input-wrap">
              <span className="currency-prefix" aria-hidden="true">₹</span>
              <input
                className="form-input amount-input"
                id="minimum-first-payment"
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={form.minFirstPayment}
                onChange={(event) => updateForm('minFirstPayment', event.currentTarget.value)}
                placeholder="0.00"
                aria-invalid={Boolean(errors.minFirstPayment)}
                aria-describedby={errors.minFirstPayment ? 'minimum-first-payment-error' : undefined}
              />
            </div>
            {errors.minFirstPayment && (
              <p className="field-error" id="minimum-first-payment-error">
                {errors.minFirstPayment}
              </p>
            )}
            {!errors.minFirstPayment && (
              <p className="field-help">Must be greater than ₹0.00 and no more than the link amount.</p>
            )}
          </div>
        )}

        <div className="form-field">
          <label className="form-label" htmlFor="customer-name">
            Customer name <span className="optional">(optional)</span>
          </label>
          <input
            className="form-input"
            id="customer-name"
            autoComplete="name"
            value={form.customer_name}
            onChange={(event) => updateForm('customer_name', event.currentTarget.value)}
            placeholder="e.g. Priya Sharma"
          />
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="customer-email">
            Customer email <span className="optional">(optional)</span>
          </label>
          <input
            className="form-input"
            id="customer-email"
            type="email"
            autoComplete="email"
            value={form.customer_email}
            onChange={(event) => updateForm('customer_email', event.currentTarget.value)}
            placeholder="name@example.com"
            aria-invalid={Boolean(errors.customer_email)}
            aria-describedby={errors.customer_email ? 'email-error' : undefined}
          />
          {errors.customer_email && (
            <p className="field-error" id="email-error">{errors.customer_email}</p>
          )}
        </div>

        <p className="field-help">This link will expire in 7 days. A unique reference ID is generated automatically.</p>

        {submitError && (
          <p className="form-error" role="alert">{submitError}</p>
        )}

        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose} disabled={pending}>
            Cancel
          </button>
          <button className="primary-button" type="submit" disabled={pending}>
            {pending ? 'Creating link…' : 'Create payment link'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
