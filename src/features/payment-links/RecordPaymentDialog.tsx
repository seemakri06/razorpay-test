import { useEffect, useRef, useState, type FormEvent } from 'react'
import { formatPaiseAsInr, parseRupeesToPaise } from '../../lib/money'
import { getAmountDue, validatePaymentAmount } from './domain'
import type { PaymentLink } from './types'

interface RecordPaymentDialogProps {
  paymentLink: PaymentLink
  onClose: () => void
  onRecord: (amount: number) => Promise<void>
}

export function RecordPaymentDialog({
  paymentLink,
  onClose,
  onRecord,
}: RecordPaymentDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const amountDue = getAmountDue(paymentLink)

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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedAmount = parseRupeesToPaise(amount)
    const validationError = validatePaymentAmount(paymentLink, parsedAmount)
    setError(validationError)

    if (validationError || parsedAmount === null) {
      return
    }

    setPending(true)
    setSubmitError(null)
    void onRecord(parsedAmount)
      .then(onClose)
      .catch((recordError: unknown) => {
        setSubmitError(
          recordError instanceof Error
            ? recordError.message
            : 'Unable to record this payment.',
        )
      })
      .finally(() => setPending(false))
  }

  const firstPaymentHint =
    paymentLink.allowPartialPayments && paymentLink.amountPaid === 0
      ? `Minimum first payment: ${formatPaiseAsInr(paymentLink.minFirstPayment ?? 0)}.`
      : paymentLink.allowPartialPayments
        ? 'Enter any positive amount up to the amount due.'
        : 'Partial payments are disabled; the full amount due is required.'

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby="record-payment-title"
      aria-describedby="record-payment-description"
      onCancel={(event) => {
        event.preventDefault()
        if (!pending) onClose()
      }}
    >
      <header className="modal-header">
        <p className="eyebrow">Record a payment</p>
        <h2 className="modal-title" id="record-payment-title">Record payment</h2>
        <p className="modal-copy" id="record-payment-description">
          Add a payment received for “{paymentLink.description}”.
        </p>
      </header>
      <form className="modal-form" onSubmit={handleSubmit} noValidate>
        <div className="payment-balance" aria-live="polite">
          <span>Amount due</span>
          <strong>{formatPaiseAsInr(amountDue)}</strong>
        </div>
        <div className="form-field">
          <label className="form-label" htmlFor="record-payment-amount">Payment amount</label>
          <div className="amount-input-wrap">
            <span className="currency-prefix" aria-hidden="true">₹</span>
            <input
              autoFocus
              className="form-input amount-input"
              id="record-payment-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(event) => {
                setAmount(event.currentTarget.value)
                setError(null)
                setSubmitError(null)
              }}
              placeholder="0.00"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'record-payment-error' : 'record-payment-help'}
            />
          </div>
          {error ? (
            <p className="field-error" id="record-payment-error">{error}</p>
          ) : (
            <p className="field-help" id="record-payment-help">{firstPaymentHint}</p>
          )}
        </div>
        {submitError && <p className="form-error" role="alert">{submitError}</p>}
        <div className="form-actions">
          <button className="secondary-button" type="button" onClick={onClose} disabled={pending}>
            Cancel
          </button>
          <button className="primary-button" type="submit" disabled={pending}>
            {pending ? 'Recording…' : 'Record payment'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
