const MAX_SAFE_PAISE = BigInt(Number.MAX_SAFE_INTEGER)

export function parseRupeesToPaise(value: string): number | null {
  const trimmed = value.trim()
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(trimmed)

  if (!match) {
    return null
  }

  const rupees = BigInt(match[1])
  const paise = rupees * 100n + BigInt((match[2] ?? '').padEnd(2, '0'))

  if (paise > MAX_SAFE_PAISE) {
    return null
  }

  return Number(paise)
}

export function formatPaiseAsInr(paise: number): string {
  if (!Number.isSafeInteger(paise) || paise < 0) {
    throw new RangeError('Amount must be a non-negative safe integer in paise.')
  }

  const rupees = Math.floor(paise / 100)
  const remainder = String(paise % 100).padStart(2, '0')
  const groupedRupees = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(rupees)

  return `₹${groupedRupees}.${remainder}`
}
