import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Bell,
  Check,
  Gauge,
  KeyRound,
  Lock,
  PieChart,
  ShieldCheck,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { cn } from '../utils/cn';

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#tracking', label: 'Tracking' },
  { href: '#budgets', label: 'Budgets' },
  { href: '#reports', label: 'Reports' },
  { href: '#security', label: 'Security' },
];

const previewMonths = [
  { label: 'May', income: 58, expense: 34 },
  { label: 'Jun', income: 72, expense: 48 },
  { label: 'Jul', income: 64, expense: 42 },
  { label: 'Aug', income: 84, expense: 56 },
  { label: 'Sep', income: 76, expense: 51 },
  { label: 'Oct', income: 92, expense: 62 },
];

const featureCards = [
  {
    number: '01',
    icon: Wallet,
    title: 'Know where it went',
    description:
      'Log expenses with a category, payment method, date and notes. Search, filter and review the details without digging through spreadsheets.',
  },
  {
    number: '02',
    icon: PieChart,
    title: 'See what is coming',
    description:
      'Set monthly category budgets, track what is left and keep upcoming bills visible before they become surprises.',
  },
  {
    number: '03',
    icon: BarChart3,
    title: 'Understand the pattern',
    description:
      'Monthly trends, category breakdowns and period comparisons turn a list of transactions into a picture you can act on.',
  },
];

const ledgerFeatures = [
  'Expense records with categories and payment methods',
  'Income entries separated by source',
  'Monthly and category budgets with progress',
  'Debts, partial repayments and per-person balances',
  'Savings goals with contributions and target dates',
  'Bill reminders for the next seven days',
];

const securityItems = [
  {
    icon: KeyRound,
    title: 'Signed sessions',
    description: 'JWT sessions identify each request and expire automatically.',
  },
  {
    icon: Lock,
    title: 'Hashed passwords',
    description: 'Passwords are hashed with bcrypt and never stored in plain text.',
  },
  {
    icon: Gauge,
    title: 'Rate-limited API',
    description: 'Request throttling reduces brute-force and abuse attempts.',
  },
  {
    icon: ShieldCheck,
    title: 'Account-scoped data',
    description: 'Every record is queried against the signed-in account.',
  },
];

const MiniStat: React.FC<{ label: string; value: string; tone?: 'default' | 'positive' | 'negative' }> = ({
  label,
  value,
  tone = 'default',
}) => (
  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">{label}</p>
    <p
      className={cn(
        'numeric mt-1.5 text-lg font-semibold tracking-tight',
        tone === 'positive' && 'text-[#8FC9AA]',
        tone === 'negative' && 'text-[#E39A9D]',
        tone === 'default' && 'text-white'
      )}
    >
      {value}
    </p>
  </div>
);

const DashboardPreview: React.FC = () => (
  <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
    <div className="rounded-3xl border border-white/10 bg-plum-950 p-2.5 shadow-2xl sm:p-3">
      <div className="rounded-2xl border border-white/10 bg-[#0B0713] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-coral">October overview</p>
            <p className="mt-1 text-sm font-semibold text-white">Your month, at a glance</p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-white/50">
            Preview
          </span>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <MiniStat label="Income" value="$6,240" tone="positive" />
          <MiniStat label="Expenses" value="$3,980" tone="negative" />
          <MiniStat label="Net" value="$2,260" />
        </div>

        <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-white/70">Income vs expenses</p>
            <div className="flex items-center gap-3 text-[9px] text-white/40">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-coral" /> Income
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#9A5B78]" /> Expenses
              </span>
            </div>
          </div>
          <div className="mt-4 flex h-24 items-end gap-2" aria-hidden="true">
            {previewMonths.map((month) => (
              <div key={month.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <div className="flex h-20 w-full items-end justify-center gap-0.5">
                  <span
                    className="w-1.5 rounded-t-sm bg-coral/90 sm:w-2"
                    style={{ height: `${month.income}%` }}
                  />
                  <span
                    className="w-1.5 rounded-t-sm bg-[#9A5B78]/80 sm:w-2"
                    style={{ height: `${month.expense}%` }}
                  />
                </div>
                <span className="text-[9px] text-white/35">{month.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-white/70">Budget check</span>
            <span className="text-white/35">3 categories</span>
          </div>
          {[
            { label: 'Food & dining', value: 68, tone: 'primary' as const },
            { label: 'Transport', value: 42, tone: 'success' as const },
            { label: 'Shopping', value: 91, tone: 'warning' as const },
          ].map((item) => (
            <div key={item.label}>
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="text-white/55">{item.label}</span>
                <span className="numeric font-semibold text-white/75">{item.value}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn(
                    'h-full rounded-full',
                    item.tone === 'primary' && 'bg-coral',
                    item.tone === 'success' && 'bg-[#8FC9AA]',
                    item.tone === 'warning' && 'bg-[#D9A45E]'
                  )}
                  style={{ width: `${item.value}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    <p className="mt-3 flex items-center gap-2 text-[11px] text-white/35">
      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-coral" />
      Illustrative interface preview. Your data is never shown here.
    </p>
  </div>
);

const Landing: React.FC = () => (
  <div className="min-h-screen bg-canvas">
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
    >
      Skip to content
    </a>

    <header className="relative overflow-hidden bg-midnight text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-ledger-grid opacity-[0.07]" />
      <div
        aria-hidden="true"
        className="absolute -right-40 top-10 h-[28rem] w-[28rem] rounded-full border border-coral/20"
      />
      <div
        aria-hidden="true"
        className="absolute -left-24 bottom-0 h-64 w-64 rounded-full border border-wine/30"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav aria-label="Landing navigation" className="flex h-20 items-center justify-between gap-4">
          <Link to="/" className="min-w-0 rounded-lg" aria-label="Expense Tracker home">
            <Logo subtitle="Personal ledger" subtitleClassName="text-white/35" />
          </Link>

          <div className="hidden items-center gap-7 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-white/60 transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-white/70 transition-colors hover:bg-white/5 hover:text-white sm:inline-flex"
            >
              Sign in
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Get started
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </nav>

        <div
          className="grid gap-14 pb-20 pt-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16 lg:pb-28 lg:pt-16"
        >
          <div className="max-w-2xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-coral" />
              Personal finance, without the noise
            </p>
            <h1 className="text-balance text-[2.75rem] font-semibold leading-[0.98] tracking-[-0.04em] text-white sm:text-6xl lg:text-[4.6rem]">
              Money, made <span className="text-coral">legible.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/60 sm:text-lg">
              Expense Tracker brings your spending, income, budgets, debts and savings goals into one
              considered workspace — so the next decision is easier than the last.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/register" className="btn btn-primary btn-lg">
                Create your account
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="btn btn-lg border border-white/15 bg-white/5 text-white hover:bg-white/10"
              >
                Sign in to your ledger
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/40">
              <span className="flex items-center gap-1.5">
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-coral" />
                Your records stay in your account
              </span>
              <span className="flex items-center gap-1.5">
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-coral" />
                Built for daily use
              </span>
            </div>
          </div>

          <DashboardPreview />
        </div>
      </div>
    </header>

    <main id="main" tabIndex={-1} className="outline-none">
      <section id="features" className="border-b border-line py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
              A complete picture
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              Not a pile of numbers. A view you can use.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted">
              Each part of the app answers a different question — then fits together into one
              coherent financial picture.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {featureCards.map((feature) => {
              const Icon = feature.icon;
              return (
                <article
                  key={feature.title}
                  className="card card-hover group relative overflow-hidden"
                >
                  <span className="absolute right-5 top-5 font-display text-3xl font-semibold text-line-strong/40">
                    {feature.number}
                  </span>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-ink">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{feature.description}</p>
                </article>
              );
            })}
          </div>

          <div className="mt-5 rounded-2xl border border-line bg-surface p-6 sm:p-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">Everything in the ledger</p>
                <p className="mt-1 text-sm text-muted">
                  One account for the records you already keep.
                </p>
              </div>
              <Badge tone="primary">Included</Badge>
            </div>
            <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {ledgerFeatures.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5 text-sm text-ink">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                    <Check aria-hidden="true" className="h-3 w-3" />
                  </span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="tracking" className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
              Expenses and income
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              Two sides of the same story.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
              Record what leaves and what arrives with enough detail to be useful later. Categories,
              payment methods, sources, dates and notes are all part of the record — not an
              afterthought.
            </p>
            <ul className="mt-7 space-y-3">
              {[
                'Search and filter expenses by category and payment method',
                'Keep income sources distinct from everyday spending',
                'Open any record to review its date, notes and details',
                'Move through long histories with pagination',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-ink">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                    <Check aria-hidden="true" className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-0">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <p className="text-sm font-semibold text-ink">Recent activity</p>
                <p className="mt-0.5 text-xs text-muted">Expenses and income together</p>
              </div>
              <Badge tone="neutral">Illustrative</Badge>
            </div>
            <div className="divide-y divide-line">
              {[
                {
                  title: 'Monthly salary',
                  meta: 'Salary · Bank transfer',
                  amount: '+$5,200.00',
                  positive: true,
                  icon: TrendingUp,
                },
                {
                  title: 'Weekly groceries',
                  meta: 'Grocery · UPI',
                  amount: '-$86.40',
                  positive: false,
                  icon: Wallet,
                },
                {
                  title: 'Electricity bill',
                  meta: 'Bills · Auto-debit',
                  amount: '-$74.10',
                  positive: false,
                  icon: Bell,
                },
                {
                  title: 'Freelance project',
                  meta: 'Freelance · Bank transfer',
                  amount: '+$640.00',
                  positive: true,
                  icon: BadgeCheck,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-center gap-3 px-5 py-4">
                    <span
                      className={cn(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                        item.positive
                          ? 'bg-success-soft text-success'
                          : 'bg-danger-soft text-danger'
                      )}
                    >
                      <Icon aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{item.title}</p>
                      <p className="truncate text-xs text-muted">{item.meta}</p>
                    </div>
                    <p
                      className={cn(
                        'numeric shrink-0 text-sm font-semibold',
                        item.positive ? 'text-success' : 'text-danger'
                      )}
                    >
                      {item.amount}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="budgets" className="border-y border-line bg-elevated/50 py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8">
          <div className="order-2 lg:order-1">
            <div className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-ink">October budgets</p>
                  <p className="mt-0.5 text-xs text-muted">Category limits and what is left</p>
                </div>
                <Badge tone="warning">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warning" />
                  1 over
                </Badge>
              </div>
              <div className="mt-6 space-y-6">
                {[
                  {
                    label: 'Food & dining',
                    spent: 420,
                    budget: 600,
                    tone: 'success' as const,
                    status: 'On track',
                  },
                  {
                    label: 'Transport',
                    spent: 190,
                    budget: 300,
                    tone: 'success' as const,
                    status: 'On track',
                  },
                  {
                    label: 'Shopping',
                    spent: 310,
                    budget: 300,
                    tone: 'danger' as const,
                    status: 'Over by $10',
                  },
                ].map((item) => (
                  <div key={item.label}>
                    <div className="mb-2 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">{item.label}</p>
                        <p className="numeric mt-0.5 text-xs text-muted">
                          ${item.spent} of ${item.budget}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'text-xs font-semibold',
                          item.tone === 'danger' ? 'text-danger' : 'text-success'
                        )}
                      >
                        {item.status}
                      </span>
                    </div>
                    <ProgressBar value={item.spent} max={item.budget} tone={item.tone} />
                  </div>
                ))}
              </div>
              <p className="mt-6 border-t border-line pt-4 text-xs text-muted">
                Progress is paired with text, so an exceeded budget is clear without relying on
                colour alone.
              </p>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
              Budgets
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              A limit is only useful when you can see it.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
              Set a monthly amount for each category. Expense Tracker calculates what has been spent,
              what remains and when a budget has been exceeded — with clear labels and progress, not
              guesswork.
            </p>
            <ul className="mt-7 space-y-3">
              {[
                'Monthly, category-based budget limits',
                'Spent, remaining and percentage used',
                'Exceeded states called out in words and icons',
                'Upcoming bill reminders alongside your plans',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-ink">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <Check aria-hidden="true" className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="reports" className="py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
              Reports and insights
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              The pattern behind the purchases.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
              Move between daily, weekly, monthly, yearly or a custom range. See the totals, the
              category split and the months where the story changed.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: 'Period filters', value: '5' },
                { label: 'Category view', value: 'Live' },
                { label: 'Monthly trend', value: '12 mo' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line bg-surface p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {item.label}
                  </p>
                  <p className="numeric mt-1 text-lg font-semibold text-ink">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">Income, expenses and net</p>
                <p className="mt-0.5 text-xs text-muted">A year in review</p>
              </div>
              <Badge tone="primary">
                <BarChart3 aria-hidden="true" className="h-3 w-3" />
                Trend
              </Badge>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-2">
              {[
                { label: 'Income', value: '$72,400', tone: 'text-success' },
                { label: 'Expenses', value: '$48,120', tone: 'text-danger' },
                { label: 'Net', value: '$24,280', tone: 'text-ink' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-elevated p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    {item.label}
                  </p>
                  <p className={cn('numeric mt-1 text-sm font-semibold sm:text-base', item.tone)}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex h-40 items-end gap-2" aria-hidden="true">
              {previewMonths.map((month) => (
                <div key={month.label} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                  <div className="flex h-32 w-full items-end justify-center gap-1">
                    <span
                      className="w-2 rounded-t bg-success/70 sm:w-3"
                      style={{ height: `${month.income}%` }}
                    />
                    <span
                      className="w-2 rounded-t bg-danger/60 sm:w-3"
                      style={{ height: `${month.expense}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted">{month.label}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-muted">
              <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
              Insights call out changes, budget pressure and savings rate.
            </p>
          </div>
        </div>
      </section>

      <section id="security" className="bg-plum-950 py-20 text-white sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-coral">
                Privacy and security
              </p>
              <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight text-white sm:text-4xl">
                A personal ledger should stay personal.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/55">
                The security model is intentionally straightforward: signed sessions, hashed
                passwords, throttled requests and records scoped to the account that owns them.
              </p>
              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-relaxed text-white/55">
                <ShieldCheck aria-hidden="true" className="mb-2 h-5 w-5 text-coral" />
                This page describes the features implemented in the application. It does not claim
                bank-level security, encryption at rest or services that are not part of the
                product.
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {securityItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-coral/10 text-coral">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-white">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/50">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-coral py-16 text-midnight sm:py-20">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-midnight/60">
              Start where you are
            </p>
            <h2 className="mt-3 text-balance text-3xl font-semibold leading-tight sm:text-4xl">
              The month is already happening. Give it a clear view.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-midnight/70 sm:text-base">
              Create an account, add your first expense and let the ledger do the remembering.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link to="/register" className="btn btn-lg bg-midnight text-white hover:bg-plum-900">
              Create your account
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="btn btn-lg border border-midnight/20 bg-transparent text-midnight hover:bg-midnight/5"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </main>

    <footer className="bg-midnight text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-sm">
            <Logo subtitle="Personal ledger" subtitleClassName="text-white/35" />
            <p className="mt-4 text-sm leading-relaxed text-white/45">
              A considered workspace for everyday financial clarity — expenses, income, budgets,
              debts, savings and reports.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
                Product
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {navLinks.slice(0, 4).map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-white/55 transition-colors hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
                Account
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/login" className="text-white/55 transition-colors hover:text-white">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="text-white/55 transition-colors hover:text-white">
                    Create account
                  </Link>
                </li>
                <li>
                  <Link
                    to="/forgot-password"
                    className="text-white/55 transition-colors hover:text-white"
                  >
                    Forgot password
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
                Trust
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a href="#security" className="text-white/55 transition-colors hover:text-white">
                    Security
                  </a>
                </li>
                <li>
                  <a href="#features" className="text-white/55 transition-colors hover:text-white">
                    What is included
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Expense Tracker. Personal finance, clearly.</p>
          <p className="flex items-center gap-2">
            <Target aria-hidden="true" className="h-3.5 w-3.5 text-coral" />
            Built for the long run.
          </p>
        </div>
      </div>
    </footer>
  </div>
);

export default Landing;
