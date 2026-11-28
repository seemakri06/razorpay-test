import { useMemo, useState } from 'react'
import {
  cancelPaymentLink,
  createPaymentLink,
  getStatusLabel,
  recordPayment,
} from '../../api/paymentLinks'
import { formatPaiseAsInr } from '../../lib/money'
import { getAmountDue, isCancellableStatus } from './domain'
import { CreatePaymentLinkDialog } from './CreatePaymentLinkDialog'
import { RecordPaymentDialog } from './RecordPaymentDialog'
import type { PaymentLink, PaymentLinkStatus } from './types'
import { usePaymentLinks } from './usePaymentLinks'

type StatusFilter = 'all' | PaymentLinkStatus

interface ToastMessage {
  message: string
  kind: 'success' | 'error'
}

const statusOptions: StatusFilter[] = [
  'all',
  'active',
  'partially_paid',
  'paid',
  'expired',
  'cancelled',
]

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function StatusBadge({ status }: { status: PaymentLinkStatus }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {getStatusLabel(status)}
    </span>
  )
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path d="M5 7.5 12 4l7 3.5v9L12 20l-7-3.5v-9Z" stroke="currentColor" strokeWidth="1.7" />
        <path d="m8.5 12 2.2 2.2 4.8-4.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

function SearchIcon() {
  return (
    <svg className="search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="8.8" cy="8.8" r="5.6" stroke="currentColor" strokeWidth="1.5" />
      <path d="m13 13 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M16.2 8a6.4 6.4 0 0 0-11.8-2L3.1 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 4.3V8h3.7M3.8 12a6.4 6.4 0 0 0 11.8 2l1.3-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 15.7V12h-3.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PaymentLinkTable({
  links,
  cancellingId,
  recordingId,
  onCancel,
  onRecord,
}: {
  links: PaymentLink[]
  cancellingId: string | null
  recordingId: string | null
  onCancel: (link: PaymentLink) => void
  onRecord: (link: PaymentLink) => void
}) {
  return (
    <div className="table-scroll">
      <table className="payment-table">
        <thead>
          <tr>
            <th scope="col">Payment link</th>
            <th scope="col">Amount · Paid · Due</th>
            <th scope="col">Status</th>
            <th scope="col">Created</th>
            <th scope="col">Expires</th>
            <th scope="col">Reference ID</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {links.map((link) => (
            <tr key={link.id}>
              <td className="description-cell">
                <div className="description-primary" title={link.description}>{link.description}</div>
                <div className="description-secondary">
                  {link.customer_name || link.customer_email || 'No customer details'}
                </div>
              </td>
              <td className="amount-cell">
                <div>{formatPaiseAsInr(link.amount)}</div>
                <div className="amount-breakdown">
                  <span>Paid {formatPaiseAsInr(link.amountPaid)}</span>
                  <span>Due {formatPaiseAsInr(getAmountDue(link))}</span>
                </div>
              </td>
              <td><StatusBadge status={link.status} /></td>
              <td>{formatDate(link.created_at)}</td>
              <td>{formatDate(link.expires_at)}</td>
              <td className="reference-cell">{link.reference_id}</td>
              <td>
                <div className="row-actions">
                  {isCancellableStatus(link.status) && (
                    <>
                      <button
                        className="text-button"
                        type="button"
                        aria-label={`Record payment for ${link.description}`}
                        disabled={recordingId === link.id}
                        onClick={() => onRecord(link)}
                      >
                        {recordingId === link.id ? 'Recording…' : 'Record payment'}
                      </button>
                      <button
                        className="text-button"
                        type="button"
                        aria-label={`Cancel ${link.description}`}
                        disabled={cancellingId === link.id || recordingId === link.id}
                        onClick={() => onCancel(link)}
                      >
                        {cancellingId === link.id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LoadingRows() {
  return (
    <div aria-label="Loading payment links" aria-live="polite">
      {Array.from({ length: 4 }, (_, index) => (
        <div className="skeleton-row" key={index}>
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton" />
          <span className="skeleton" />
        </div>
      ))}
    </div>
  )
}

function EmptyState({
  title,
  copy,
  onReset,
}: {
  title: string
  copy: string
  onReset?: () => void
}) {
  return (
    <div className="list-state">
      <span className="state-symbol" aria-hidden="true">↗</span>
      <h3 className="state-title">{title}</h3>
      <p className="state-copy">{copy}</p>
      {onReset && (
        <button className="secondary-button" type="button" onClick={onReset}>
          Clear search and filters
        </button>
      )}
    </div>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="list-state" role="alert">
      <span className="state-symbol" aria-hidden="true">!</span>
      <h3 className="state-title">We couldn’t load your payment links</h3>
      <p className="state-copy">The mock payment service didn’t respond. Try again in a moment.</p>
      <button className="secondary-button" type="button" onClick={onRetry}>Retry</button>
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  tone,
  caption,
  currency,
}: {
  label: string
  value: string
  icon: string
  tone?: 'green' | 'amber'
  caption: string
  currency?: boolean
}) {
  return (
    <article className="stat-card">
      <div className="stat-topline">
        <span className="stat-label">{label}</span>
        <span className={`stat-icon ${tone ?? ''}`} aria-hidden="true">{icon}</span>
      </div>
      <p className={`stat-value ${currency ? 'currency' : ''}`}>{value}</p>
      <p className="stat-caption">{caption}</p>
    </article>
  )
}

export function PaymentLinksDashboard() {
  const { links, loading, error, refresh, upsertLink } = usePaymentLinks()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [recordDialogLink, setRecordDialogLink] = useState<PaymentLink | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [recordingId, setRecordingId] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const filteredLinks = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase()

    return links.filter((link) => {
      const matchesStatus = statusFilter === 'all' || link.status === statusFilter
      const matchesSearch =
        !normalizedSearch ||
        [
          link.description,
          link.customer_name,
          link.customer_email,
          link.reference_id,
        ].some((value) => value.toLocaleLowerCase().includes(normalizedSearch))

      return matchesStatus && matchesSearch
    })
  }, [links, search, statusFilter])

  const paidLinks = useMemo(
    () => links.filter((link) => link.status === 'paid'),
    [links],
  )
  const collectedAmount = paidLinks.reduce((total, link) => total + BigInt(link.amount), 0n)
  const activeCount = links.filter((link) => link.status === 'active').length

  async function handleCreate(input: Parameters<typeof createPaymentLink>[0]) {
    const created = await createPaymentLink(input)
    upsertLink(created)
    setCreateDialogOpen(false)
    setToast({ message: 'Payment link created successfully.', kind: 'success' })
  }

  async function handleRecord(link: PaymentLink, amount: number) {
    setRecordingId(link.id)

    try {
      const updated = await recordPayment(link.id, amount)
      upsertLink(updated)
      setRecordDialogLink(null)
      setToast({ message: 'Payment recorded successfully.', kind: 'success' })
    } finally {
      setRecordingId(null)
    }
  }

  async function handleCancel(link: PaymentLink) {
    const shouldCancel = window.confirm(
      `Cancel the payment link for “${link.description}”? This can’t be undone.`,
    )

    if (!shouldCancel) {
      return
    }

    setCancellingId(link.id)

    try {
      const cancelled = await cancelPaymentLink(link.id)
      upsertLink(cancelled)
      setToast({ message: 'Payment link cancelled.', kind: 'success' })
    } catch (cancelError) {
      setToast({
        message:
          cancelError instanceof Error
            ? cancelError.message
            : 'Unable to cancel this payment link.',
        kind: 'error',
      })
    } finally {
      setCancellingId(null)
    }
  }

  function clearFilters() {
    setSearch('')
    setStatusFilter('all')
  }

  const showingEmpty = !loading && !error && filteredLinks.length === 0

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand" aria-label="Paydesk home">
            <BrandMark />
            <span className="brand-name">paydesk</span>
          </div>
          <div className="topbar-right">
            <span>Acme Studio</span>
            <span className="merchant-avatar" aria-hidden="true">AS</span>
          </div>
        </div>
      </header>

      <main className="page">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <span>Dashboard</span><span aria-hidden="true">/</span>
          <span>Payments</span><span aria-hidden="true">/</span>
          <span className="current" aria-current="page">Payment links</span>
        </nav>

        <section className="page-heading" aria-labelledby="page-title">
          <div>
            <p className="eyebrow">Payments</p>
            <h1 id="page-title">Payment links</h1>
            <p className="heading-copy">Create and manage payment links for your customers.</p>
          </div>
          <button
            className="primary-button"
            type="button"
            onClick={() => setCreateDialogOpen(true)}
          >
            <span className="plus-icon" aria-hidden="true">+</span>
            Create payment link
          </button>
        </section>

        <section className="stats-grid" aria-label="Payment link summary">
          <StatCard
            label="Total links"
            value={String(links.length)}
            icon="↗"
            caption="All payment links"
          />
          <StatCard
            label="Active"
            value={String(activeCount)}
            icon="◷"
            tone="amber"
            caption="Awaiting payment"
          />
          <StatCard
            label="Paid"
            value={String(paidLinks.length)}
            icon="✓"
            tone="green"
            caption="Successfully collected"
          />
          <StatCard
            label="Collected"
            value={formatPaiseAsInr(collectedAmount)}
            icon="₹"
            tone="green"
            currency
            caption="From paid links"
          />
        </section>

        <section className="content-card" aria-labelledby="link-list-heading">
          <div className="list-header">
            <div className="list-title-wrap">
              <h2 className="list-title" id="link-list-heading">All payment links</h2>
              <span className="list-count" aria-live="polite">
                {loading ? 'Loading…' : `${filteredLinks.length} shown`}
              </span>
            </div>
            <div className="list-tools">
              <label className="search-wrap">
                <span className="sr-only">Search payment links</span>
                <SearchIcon />
                <input
                  className="search-input"
                  type="search"
                  placeholder="Search links, customer or ID"
                  value={search}
                  onChange={(event) => setSearch(event.currentTarget.value)}
                />
              </label>
              <label>
                <span className="sr-only">Filter by status</span>
                <select
                  className="filter-select"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.currentTarget.value as StatusFilter)}
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status === 'all' ? 'All statuses' : getStatusLabel(status)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="icon-button"
                type="button"
                onClick={() => void refresh()}
                aria-label="Refresh payment links"
                title="Refresh"
                disabled={loading}
              >
                <RefreshIcon />
              </button>
            </div>
          </div>

          {loading ? (
            <LoadingRows />
          ) : error ? (
            <ErrorState onRetry={() => void refresh()} />
          ) : showingEmpty ? (
            <EmptyState
              title={links.length === 0 ? 'No payment links yet' : 'No matching payment links'}
              copy={
                links.length === 0
                  ? 'Create your first payment link and share it with a customer.'
                  : 'Try a different search or status filter.'
              }
              onReset={links.length > 0 ? clearFilters : undefined}
            />
          ) : (
            <PaymentLinkTable
              links={filteredLinks}
              cancellingId={cancellingId}
              recordingId={recordingId}
              onCancel={(link) => void handleCancel(link)}
              onRecord={setRecordDialogLink}
            />
          )}

          <div className="list-footer">
            <span>Amounts shown in Indian rupees (INR)</span>
            <span>Demo data · {filteredLinks.length} payment {filteredLinks.length === 1 ? 'link' : 'links'}</span>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span>© 2026 Paydesk. Merchant payments made simple.</span>
          <span className="footer-safe">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 1.5 13 3.4v4.1c0 3.1-2.1 5.7-5 7-2.9-1.3-5-3.9-5-7V3.4l5-1.9Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              <path d="m5.5 7.8 1.7 1.7 3.4-3.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Mock environment · No real payments
          </span>
        </div>
      </footer>

      {createDialogOpen && (
        <CreatePaymentLinkDialog
          onClose={() => setCreateDialogOpen(false)}
          onCreate={handleCreate}
        />
      )}

      {recordDialogLink && (
        <RecordPaymentDialog
          paymentLink={recordDialogLink}
          onClose={() => setRecordDialogLink(null)}
          onRecord={(amount) => handleRecord(recordDialogLink, amount)}
        />
      )}

      {toast && (
        <div
          className={`toast ${toast.kind === 'error' ? 'error' : ''}`}
          role="status"
          aria-live="polite"
          key={toast.message}
        >
          <span className="toast-symbol" aria-hidden="true">
            {toast.kind === 'success' ? '✓' : '!'}
          </span>
          {toast.message}
        </div>
      )}
    </div>
  )
}
