# Security & Production Release Checklist — Sophie Bilynska Cosmetics

Mandatory backend, privacy, and launch rules for all contributors and AI agents.

## 1. API & Input Security
- **Validate on the server:** every public `POST` / `PUT` / `PATCH` / `DELETE` route must validate payloads with a Zod schema from `src/lib/validation.ts` (never trust client validation alone).
- **Rate-limit public endpoints:** every unauthenticated write endpoint (`/api/orders`, `/api/contact`, `/api/newsletter`, auth OTP, etc.) must apply `hitRateLimit()` + `getClientIp()` and return `429` with `Retry-After`.
- **Least privilege & auth:** never expose `/api/admin/*` or customer order/profile data without verified session/role checks. Never expose `/dev/ui-kit` in production (`NODE_ENV !== "development"` must return HTTP `404`).
- **Safe rendering:** no `dangerouslySetInnerHTML` with user-supplied data; no raw SQL string interpolation (use Prisma parameterized queries).

## 2. Secrets & PII Hygiene
- Never commit `.env*`, API keys, OAuth secrets, Monobank tokens, or database dumps.
- Never place secrets in `NEXT_PUBLIC_*` variables.
- Never log PII (phones, emails, addresses), session tokens, cookies, or payment payloads via `console.log` / `console.error`.
- E2E tests must mock `/api/orders`, `/api/nova-poshta`, and payment webhooks — never create real orders, invoices, or charges.

## 3. Pre-Launch Checklist (Before Public Go-Live)
- [ ] Replace every `[ЗАПОВНИТИ: ...]` legal placeholder in `/offer` and `/privacy` with approved legal entity details.
- [ ] Verify production environment variables (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RESEND_API_KEY`, Google OAuth, `MONOBANK_TOKEN`, Nova Poshta, Checkbox ПРРО).
- [ ] Run `npx prisma migrate deploy` against production Postgres with verified automated backups.
- [ ] Confirm `/dev/ui-kit` returns HTTP `404` on production domain.
- [ ] Confirm `CI Quality Gate` (`verify-and-build`, `playwright-qa`, `visual-regression`, `pages`) is 100% `SUCCESS` on the release SHA.
