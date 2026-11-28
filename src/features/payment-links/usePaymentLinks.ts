import { useCallback, useEffect, useState } from 'react'
import { listPaymentLinks } from '../../api/paymentLinks'
import type { PaymentLink } from './types'

interface PaymentLinksState {
  links: PaymentLink[]
  loading: boolean
  error: string | null
}

export function usePaymentLinks() {
  const [state, setState] = useState<PaymentLinksState>({
    links: [],
    loading: true,
    error: null,
  })

  const refresh = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: null }))

    try {
      const links = await listPaymentLinks()
      setState({ links, loading: false, error: null })
    } catch (error) {
      setState((current) => ({
        ...current,
        loading: false,
        error: error instanceof Error ? error.message : 'Unable to load payment links.',
      }))
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const upsertLink = useCallback((updatedLink: PaymentLink) => {
    setState((current) => ({
      ...current,
      links: [
        updatedLink,
        ...current.links.filter((link) => link.id !== updatedLink.id),
      ],
    }))
  }, [])

  return { ...state, refresh, upsertLink }
}
