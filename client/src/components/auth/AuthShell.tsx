import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BarChart3, Check, ShieldCheck, Wallet } from 'lucide-react';
import { Logo } from '../ui/Logo';

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const highlights = [
  {
    icon: Wallet,
    title: 'One clear workspace',
    description: 'Expenses, income, budgets, debts and savings goals together.',
  },
  {
    icon: BarChart3,
    title: 'Reports you can read',
    description: 'Monthly trends and category breakdowns without the spreadsheet.',
  },
  {
    icon: ShieldCheck,
    title: 'Records scoped to you',
    description: 'Every query is tied to the account that signed in.',
  },
];

export const AuthShell: React.FC<AuthShellProps> = ({
  eyebrow,
  title,
  description,
  children,
  footer,
}) => (
  <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
    <aside className="relative hidden overflow-hidden bg-midnight text-white lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
      <div aria-hidden="true" className="absolute inset-0 bg-ledger-grid opacity-[0.08]" />
      <div
        aria-hidden="true"
        className="absolute -right-40 top-16 h-[30rem] w-[30rem] rounded-full border border-coral/20"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full border border-wine/40"
      />

      <Link to="/" className="relative w-fit rounded-xl" aria-label="Expense Tracker home">
        <Logo subtitle="Personal ledger" subtitleClassName="text-white/35" />
      </Link>

      <div className="relative max-w-md py-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-coral">
          A personal ledger
        </p>
        <h2 className="mt-4 text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight text-white xl:text-5xl">
          Every number, in its place.
        </h2>
        <p className="mt-5 text-sm leading-relaxed text-white/55">
          A considered workspace for the everyday money questions — what came in, what went out,
          and what is left to decide.
        </p>

        <ul className="mt-9 space-y-5">
          {highlights.map((highlight) => {
            const Icon = highlight.icon;
            return (
              <li key={highlight.title} className="flex items-start gap-3.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-coral">
                  <Icon aria-hidden="true" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{highlight.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/45">
                    {highlight.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-white/75">
            <Check aria-hidden="true" className="h-4 w-4 text-coral" />
            Your records stay in your account
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/40">
            Expense Tracker does not connect to your bank or move money. You stay in control of
            what is recorded.
          </p>
        </div>
      </div>

      <p className="relative text-[11px] text-white/30">
        © {new Date().getFullYear()} Expense Tracker. Personal finance, clearly.
      </p>
    </aside>

    <div className="flex min-h-screen flex-col">
      <header className="flex h-20 shrink-0 items-center justify-between gap-4 px-4 sm:px-6 lg:justify-end lg:px-10">
        <Link to="/" className="min-w-0 rounded-lg lg:hidden" aria-label="Expense Tracker home">
          <Logo markClassName="h-9 w-9 rounded-lg" wordmarkClassName="text-base" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg px-1 py-1 text-sm font-semibold text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to home
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
        <div className="w-full max-w-md">
          <div className="mb-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">
              {eyebrow}
            </p>
            <h1 className="mt-3 text-balance font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted">{description}</p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-7">
            {children}
          </div>

          {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
        </div>
      </main>

      <footer className="flex shrink-0 items-center justify-center gap-2 px-4 pb-6 text-xs text-muted/80">
        <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-success" />
        Signed sessions, hashed passwords, account-scoped data.
      </footer>
    </div>
  </div>
);
