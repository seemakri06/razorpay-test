# Payment Links Manager

## Goal

Merchant dashboard to create, list, filter and cancel Razorpay-style

Payment Links. Backend is mocked; no real credentials anywhere.

## Stack

React + TypeScript (Vite), Tailwind, Vitest + Testing Library, Playwright.

Do not add new dependencies without asking.

## Commands

- npm run dev | npm run test | npm run lint | npm run typecheck

- npx playwright test

## Structure

src/api/ mock API (latency + random failures)

src/features/payment-links/ components, hooks, types

src/lib/money.ts all paise <-> rupee conversion and INR formatting

src/lib/\*.test.ts unit tests live beside code

## Domain rules

- Amounts, `amountPaid`, and `minFirstPayment` are non-negative integer paise everywhere. Convert rupees only at form and display boundaries; never use floating-point arithmetic for payment totals.

- Partial payments are opt-in. When enabled, `minFirstPayment` is required, greater than zero, and no greater than the link amount.

- Derive `amountDue` as `amount - amountPaid`. Derive statuses as active (`amountPaid === 0`), partially_paid (`0 < amountPaid < amount`), paid (`amountPaid >= amount`), or expired. Paid takes precedence over expiry; expiry takes precedence over active/partially_paid once `expires_at` has passed. Preserve cancelled links as cancelled.

- Payments must be positive and no greater than `amountDue`. A non-partial link only accepts its full remaining balance. On a partial link's first payment, enforce `minFirstPayment`, except when the remaining balance is below that minimum; then only the full remaining balance is allowed.

- Keep payment links and `amountPaid` in localStorage. Normalize legacy links (including `created` status and missing partial-payment fields); empty or malformed storage must recover to the mock seed data.

- Active and partially_paid links can record payments and be cancelled. Paid and expired links cannot be cancelled or accept payments.

- Every created link has a unique reference_id (idempotency).

- Format INR with Indian grouping (₹1,23,456.00).

## UI standards

- Every list has loading, empty and error (with Retry) states.

- Labelled inputs, inline validation, keyboard operable, aria-live for toasts.

- Disable submit while pending.

## Security

- Never put secrets in client code or VITE\_ vars.

- Never mark a link paid from URL params; status comes from the API response.

## Workflow

- Plan first, then implement in small steps; show a summary of the diff.

- Do not touch files unrelated to the task.

- No `any`, no floats for money, no skipped validation.

## Definition of done

Typecheck, lint and tests pass; acceptance criteria verified in the browser;

new logic has a unit test; one commit per logical change.
