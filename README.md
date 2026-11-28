# Payment Links Manager

A merchant dashboard for creating, searching, filtering, recording full or partial payments, and cancelling mock payment links. Payment links and paid balances persist in local storage; no real payment credentials or payment processing are used.

## Development

- `npm run dev` starts the Vite development server.
- `npm run typecheck` runs the TypeScript project checks.
- `npm run lint` runs ESLint.
- `npm run test` runs Vitest and Testing Library tests.
- `npm run test:e2e` or `npx playwright test` runs the browser acceptance test.
- `npm run build` type-checks and builds the app.

The mock API includes request latency and occasional failures so loading, error, and retry states can be exercised. Amounts are stored as integer paise. Payment status and outstanding due are derived from amount paid and expiry time, and legacy stored links are upgraded with default partial-payment settings.
