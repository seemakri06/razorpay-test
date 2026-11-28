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

- Amounts are integer paise everywhere. Convert only at the form and display edge.

- Statuses: created | paid | expired | cancelled. Paid/expired links cannot be cancelled.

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
