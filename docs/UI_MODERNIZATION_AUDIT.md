# UI Modernization — Codebase Audit & Implementation Plan

Date: 2026-11-26
Branch: `feature/expense-tracker-ui-modernization`
Baseline: `main` @ `acae50f` (working tree clean, up to date with `origin/main`)

## 1. Architecture snapshot

| Layer | Technology | Notes |
| --- | --- | --- |
| Frontend | React 18, TypeScript, Vite 5, Tailwind 3.4 | Single-page app, class-based dark mode |
| Routing | React Router 6 | All app routes are protected except auth pages |
| Data fetching | Axios | JWT attached from `localStorage`; 401 interceptor |
| Charts | Recharts 2 | Used on Dashboard, Reports, Insights |
| Icons | Lucide React | Consistent icon source |
| Forms | Native controlled inputs | React Hook Form, Zod, date-fns and lodash are installed but unused |
| Backend | Node, Express, TypeScript, Mongoose | REST API under `/api` |
| Auth | JWT (7d), bcryptjs | Token in `localStorage` |
| Hardening | Helmet, CORS, express-rate-limit | 100 requests / 15 minutes |

### Route map

Public: `/login`, `/register`, `/forgot-password`, `/reset-password`.
Protected: `/` (Dashboard), `/expenses`, `/income`, `/budgets`, `/debts`,
`/savings-goals`, `/reminders`, `/reports`, `/insights`, `/settings`.
Fallback: `*` redirects to `/`.

There is currently **no public landing page**. `/` is the authenticated dashboard,
so a new landing page must be served at `/` only for unauthenticated visitors to
preserve existing authenticated routing.

## 2. Existing functionality discovered

- Authentication: register, login, JWT session restore via `/auth/profile`,
  profile update, change password, forgot/reset password screens.
- Dashboard: period selector (month = last 30 days, year = YTD, all time),
  total balance/income/expense/savings, category breakdown, income vs expense,
  recent transactions, client-side debt summary and savings-goal summary.
- Expenses: list, create, edit, delete, pagination, client-side search and
  category filter; categories and payment methods are fixed enums.
- Income: list, create, edit, delete, pagination, client-side search.
- Budgets: monthly category budgets, spent/remaining/percentage and exceeded
  state computed by the backend, create/edit/delete.
- Debts: borrow/lend/return entries, person-name autocomplete, partial
  repayments, status (`pending`, `partially_returned`, `returned`), per-person
  summary, filters and search. Legacy `returned` borrow/lend rows are treated
  as repayments by existing calculations.
- Savings goals: CRUD, contributions, progress, status, filters.
- Reminders: CRUD, mark paid, recurring flags, upcoming bills (next 7 days).
- Reports: daily/weekly/monthly/yearly/all-time or custom range totals, category
  breakdown, highest expense, 12-month trend for the current year.
- Insights: server-generated summary, warnings, insights, recommendations and
  top categories.
- Settings: name, currency, language, password change, theme toggle, logout.
- Backend status indicator: polls `/api` and shows connected/disconnected state.

## 3. API surface (must remain compatible)

- `/api/auth`: register, login, profile (GET/PUT), change-password,
  forgot-password, reset-password.
- `/api/expenses`: list (search/category/date/paymentMethod/sort/pagination),
  get, create, update, delete.
- `/api/income`: list (search/source/date/sort/pagination), get, create, update,
  delete.
- `/api/budgets`: list (month/year) with computed `spent`, `remaining`,
  `percentage`, `isExceeded`; get, create, update, delete.
- `/api/debts`: list (search/type/status/sort/pagination), get, create, update,
  `POST /:id/return`, delete.
- `/api/savings-goals`: list, get, create, update, contribute, delete.
- `/api/reminders`: list, upcoming, get, create, update, delete.
- `/api/analytics`: dashboard, reports, monthly-trend.
- `/api/insights`: summary, warnings, insights, recommendations.

No backend contract change is required for the UI modernization. The debt export
will use the existing authorized list endpoint and page through results in the
browser, so no debt data leaves the user's device and no new API is introduced.

## 4. Data model notes relevant to export

`Debt`: `title`, `amount`, `type` (`borrow` | `lend` | `return`), `personName`,
`date`, optional `dueDate`, `status`, `returnedAmount`, optional `notes`,
`createdAt`, `updatedAt`, `user`.

There is **no separate payment-history collection**. The only repayment record
is the aggregate `returnedAmount` plus the status. Exports must state this
honestly and must not fabricate individual payment rows. Derived values
(`remainingAmount`) can be included because they are simple arithmetic on
existing fields.

## 5. Current UI/UX problems

- No landing page; first-time visitors are sent straight to login.
- Ad-hoc Tailwind classes per page; no design tokens or reusable primitives.
- Default blue `primary` palette and generic gray surfaces; no product identity.
- Tables are desktop-only and overflow on small screens.
- Delete uses blocking `window.confirm`; no success/error feedback.
- Forms have no inline validation, loading states or server-error display.
- Theme choice is not persisted and only exists inside Settings.
- Dashboard has no empty states, chart labels overflow, and the "Income vs
  Expenses" chart is a single bar.
- Reports and Insights use the old blue/green/red palette and have no empty
  states.
- Savings goals contain broken `btn-primary`/`btn-secondary` classes and read
  currency from a non-existent `localStorage.currency` key.
- `BackendStatusIndicator` floats over page content even when connected.
- The Axios 401 interceptor redirects on failed login, which can wipe the login
  error message and reload the page.

## 6. Pre-existing risks / defects to address carefully

1. **Tracked credentials**: `server/.env.example` contains a real-looking
   MongoDB URI with credentials. It must be sanitized; credentials should be
   rotated because they remain in Git history.
2. **Password reset**: the backend returns a reset JWT in the response and does
   not send email. The UI currently claims an email was sent. This is a
   pre-existing security/product issue. The redesign will not repeat the claim
   in marketing copy; fixing the backend flow is out of scope for the UI work
   and will be reported.
3. **Rate limiting**: the global limit (100/15 min) may be hit during heavy
   testing. Do not run destructive or load tests against the production API.
4. **Production database**: `.env` points at a hosted database. Automated tests
   must not create/delete live records.
5. **Vite proxy** targets port 5000; `server.ts` falls back to 5001 but the
   local `.env` sets `PORT=5000`. No change needed.
6. **No test suite** exists in either package. Verification will use TypeScript,
   production builds and manual browser checks; this will be stated in the final
   report rather than inventing test results.

## 7. Design direction

Five-color palette:

- Midnight `#040512`
- Dark Plum `#311C2E`
- Wine `#6A354B`
- Muted Red `#923A3E`
- Coral `#D26861`

Semantic tokens will be defined as CSS variables and exposed through Tailwind:

- Canvas/surface/elevated, ink/muted, line/line-strong.
- Primary = coral (dark foreground for AA contrast), accent = wine.
- Expense/danger = muted red, income/success = harmonized sage, warning = ochre.
- Dark sidebar in both themes (plum in light, midnight in dark) with coral
  active states.

Typography: **Fraunces** for display headings and **Manrope** for interface and
tabular financial figures. Both loaded from Google Fonts with system fallbacks.

## 8. Implementation plan and dependencies

| Module | Scope | Depends on |
| --- | --- | --- |
| 0 | This audit | — |
| 1 | Tokens, typography, CSS primitives, Button/Field/Modal/Badge/PageHeader/EmptyState/Toast/Theme, sidebar and app shell | 0 |
| 2 | Public landing page at `/` for guests; dashboard remains at `/` for authenticated users | 1 |
| 3 | Login, registration, forgot/reset password redesign; fix 401 interceptor | 1 |
| 4 | Dashboard with real API data, real monthly trend, budgets, empty states | 1 |
| 5 | Expense management, server-side filters, responsive list, detail view, confirm dialog | 1, 3 |
| 6 | Income management with the same interaction quality, income-specific identity | 1, 5 |
| 7 | Budget management, progress semantics, warnings not relying on color | 1 |
| 8 | Debt UI + JSON export + A4 PDF + print | 1, 7 |
| 9 | Reports and Insights redesign | 1, 4 |
| 10 | Settings, persisted theme, profile/password/preferences | 1 |
| 11 | Savings goals, reminders, responsive/accessibility polish, final fixes | all |

## 9. Guardrails

- No rebuild, no backend architecture change, no admin panel.
- No API contract changes; no destructive migrations.
- No mock data in production paths. Landing-page preview data is clearly
  presentational only and never fetched as user data.
- No removed features. Existing debt arithmetic and legacy repayment handling
  are preserved exactly.
- Every visible control must work. No placeholder actions.
- Each module is type-checked, built, reviewed and committed separately.
- PDF generation is client-side only, via a lazily loaded PDF library; no debt
  data is sent to a third party.

## 10. Module 0 result

The codebase is a working, conventional MERN expense tracker with more features
than the brief listed (savings goals, reminders, insights, password reset).
The safest modernization path is an additive design system plus page-by-page
recomposition that keeps every API call, calculation and route intact. Baseline
client and server production builds both pass before any changes.
