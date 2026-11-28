import { expect, test, type Page } from '@playwright/test'

async function loadPaymentLinks(page: Page) {
  const rows = page.getByRole('row')

  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      await expect(rows.nth(1)).toBeVisible({ timeout: 4_000 })
      return
    } catch {
      const retryButton = page.getByRole('button', { name: 'Retry' })

      if (await retryButton.isVisible()) {
        await retryButton.click()
      } else if (attempt === 4) {
        throw new Error('Payment links did not load after retries.')
      }
    }
  }
}

test('creates, filters, and cancels an eligible payment link', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Payment links', exact: true })).toBeVisible()
  await loadPaymentLinks(page)

  await page.getByRole('button', { name: 'Create payment link' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Create payment link' }).click()
  await expect(dialog.getByText('Enter a short description for this payment.')).toBeVisible()
  await expect(dialog.getByText('Enter a valid amount with up to two decimal places.')).toBeVisible()

  await dialog.getByLabel('Description').fill('Browser acceptance order')
  await dialog.getByLabel('Amount').fill('123456.78')
  await dialog.getByLabel('Customer name (optional)').fill('Sam Merchant')
  await dialog.getByLabel('Customer email (optional)').fill('sam@example.com')
  await dialog.getByRole('button', { name: 'Create payment link' }).click()
  await expect(page.getByRole('status')).toContainText('Payment link created successfully.')

  await page.getByRole('searchbox', { name: 'Search payment links' }).fill('Browser acceptance')
  const createdRow = page.getByRole('row').filter({ hasText: 'Browser acceptance order' })
  await expect(createdRow).toContainText('₹1,23,456.78')
  await page.getByLabel('Filter by status').selectOption('created')
  await expect(createdRow).toContainText('Created')

  page.once('dialog', (confirmation) => confirmation.accept())
  await createdRow.getByRole('button', { name: 'Cancel Browser acceptance order' }).click()
  await expect(page.getByRole('status')).toContainText('Payment link cancelled.')
  await page.getByLabel('Filter by status').selectOption('cancelled')
  const cancelledRow = page.getByRole('row').filter({ hasText: 'Browser acceptance order' })
  await expect(cancelledRow).toContainText('Cancelled')
  await expect(
    cancelledRow.getByRole('button', { name: 'Cancel Browser acceptance order' }),
  ).toHaveCount(0)
})
