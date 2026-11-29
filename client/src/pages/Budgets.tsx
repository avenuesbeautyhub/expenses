import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Edit3,
  PiggyBank,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { budgetAPI } from '../services/api';
import { Budget, EXPENSE_CATEGORIES } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Field';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Alert } from '../components/ui/Alert';
import { ProgressBar, ProgressTone } from '../components/ui/ProgressBar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Tooltip } from '../components/ui/Tooltip';
import Modal from '../components/Modal';
import {
  formatCurrency,
  formatPercent,
  getErrorMessage,
} from '../utils/format';

const MONTH_NAMES = Array.from({ length: 12 }, (_, i) =>
  new Date(0, i).toLocaleString('default', { month: 'long' })
);

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 7 }, (_, i) => CURRENT_YEAR - 2 + i);

const NEAR_LIMIT_THRESHOLD = 80;

interface BudgetStatus {
  tone: ProgressTone;
  badgeTone: 'danger' | 'warning' | 'success';
  label: string;
}

const budgetStatus = (budget: Budget): BudgetStatus => {
  const percentage = budget.percentage ?? 0;

  if (budget.isExceeded || percentage >= 100) {
    return { tone: 'danger', badgeTone: 'danger', label: 'Exceeded' };
  }
  if (percentage >= NEAR_LIMIT_THRESHOLD) {
    return { tone: 'warning', badgeTone: 'warning', label: 'Near limit' };
  }
  return { tone: 'success', badgeTone: 'success', label: 'On track' };
};

const SummaryStat: React.FC<{ label: string; value: string; hint?: string }> = ({
  label,
  value,
  hint,
}) => (
  <div className="rounded-xl border border-line bg-elevated/50 p-4">
    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
    <p className="numeric mt-1.5 text-lg font-semibold tracking-tight text-ink sm:text-xl">
      {value}
    </p>
    {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
  </div>
);

const BudgetCard: React.FC<{
  budget: Budget;
  currency: string;
  onEdit: () => void;
  onDelete: () => void;
}> = ({ budget, currency, onEdit, onDelete }) => {
  const status = budgetStatus(budget);
  const spent = budget.spent ?? 0;
  const remaining = budget.remaining ?? budget.amount - spent;
  const percentage = budget.percentage ?? 0;

  return (
    <article className="card flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-ink">{budget.category}</h3>
          <p className="mt-0.5 text-xs text-muted">
            {MONTH_NAMES[(budget.month ?? 1) - 1]} {budget.year}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <Tooltip label="Edit budget">
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${budget.category} budget`}
              className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              <Edit3 aria-hidden="true" className="h-4 w-4" />
            </button>
          </Tooltip>
          <Tooltip label="Delete budget">
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${budget.category} budget`}
              className="rounded-lg p-2 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>
      </div>

      <div className="mt-4">
        <ProgressBar
          value={Math.min(spent, budget.amount)}
          max={budget.amount}
          tone={status.tone}
          label={`${formatPercent(percentage, 1)} of budget used`}
          valueLabel={formatCurrency(spent, currency)}
          showValue
        />
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Budget</dt>
          <dd className="numeric mt-1 text-sm font-semibold text-ink">
            {formatCurrency(budget.amount, currency)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Spent</dt>
          <dd className="numeric mt-1 text-sm font-semibold text-ink">
            {formatCurrency(spent, currency)}
          </dd>
        </div>
        <div>
          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Remaining</dt>
          <dd
            className={`numeric mt-1 text-sm font-semibold ${
              remaining < 0 ? 'text-danger' : 'text-success'
            }`}
          >
            {formatCurrency(remaining, currency)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between gap-2">
        <Badge tone={status.badgeTone}>{status.label}</Badge>
        {budget.isExceeded && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
            <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
            Over by {formatCurrency(Math.abs(remaining), currency)}
          </span>
        )}
      </div>
    </article>
  );
};

const BudgetFormModal: React.FC<{
  budget: Budget | null;
  currency: string;
  defaultMonth: number;
  defaultYear: number;
  onClose: () => void;
  onSaved: (mode: 'create' | 'update') => void;
}> = ({ budget, currency, defaultMonth, defaultYear, onClose, onSaved }) => {
  const toast = useToast();
  const now = new Date();
  const [form, setForm] = useState({
    category: budget?.category ?? EXPENSE_CATEGORIES[0],
    amount: budget ? String(budget.amount) : '',
    month: String(budget?.month ?? defaultMonth),
    year: String(budget?.year ?? defaultYear),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    const amount = Number(form.amount);
    const month = Number(form.month);
    const year = Number(form.year);

    if (!form.category) next.category = 'Choose a category.';
    if (!form.amount.trim() || !Number.isFinite(amount) || amount <= 0) {
      next.amount = 'Enter an amount greater than zero.';
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      next.month = 'Choose a valid month.';
    }
    if (!Number.isInteger(year) || year < 2020 || year > 2100) {
      next.year = 'Enter a year between 2020 and 2100.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError('');
    if (!validate()) return;

    setSaving(true);

    try {
      const payload = {
        category: form.category,
        amount: Number(form.amount),
        month: Number(form.month),
        year: Number(form.year),
      };

      if (budget) {
        await budgetAPI.updateBudget(budget._id, payload);
        toast.success('Budget updated', `${payload.category} for ${MONTH_NAMES[payload.month - 1]} ${payload.year} was saved.`);
      } else {
        await budgetAPI.createBudget(payload);
        toast.success('Budget created', `${payload.category} for ${MONTH_NAMES[payload.month - 1]} ${payload.year} was added.`);
      }

      onSaved(budget ? 'update' : 'create');
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to save this budget. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title={budget ? 'Edit budget' : 'Add a budget'}
      description={
        budget
          ? 'Adjust the limit or move it to a different period.'
          : 'Set a monthly spending limit for a category. Progress is tracked against your expenses.'
      }
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="budget-form" loading={saving}>
            {budget ? 'Save changes' : 'Add budget'}
          </Button>
        </>
      }
    >
      <form id="budget-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <Select
          label="Category"
          value={form.category}
          onChange={(event) => update('category', event.target.value)}
          error={errors.category}
          required
          disabled={saving}
        >
          {EXPENSE_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>

        <Input
          label="Monthly limit"
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          value={form.amount}
          onChange={(event) => update('amount', event.target.value)}
          placeholder="0.00"
          error={errors.amount}
          required
          disabled={saving}
          trailing={
            <span className="pr-2 text-xs font-semibold uppercase tracking-wide text-muted">
              {currency}
            </span>
          }
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Month"
            value={form.month}
            onChange={(event) => update('month', event.target.value)}
            error={errors.month}
            required
            disabled={saving}
          >
            {MONTH_NAMES.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </Select>

          <Select
            label="Year"
            value={form.year}
            onChange={(event) => update('year', event.target.value)}
            error={errors.year}
            required
            disabled={saving}
          >
            {YEAR_OPTIONS.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </Select>
        </div>

        {!budget && (
          <p className="text-xs leading-relaxed text-muted">
            Defaults shown for {MONTH_NAMES[now.getMonth()]} {now.getFullYear()}. Spent amounts
            are calculated from expenses in the selected month.
          </p>
        )}
      </form>
    </Modal>
  );
};

const Budgets: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Budget | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestRef = useRef(0);

  const loadBudgets = useCallback(async (targetMonth: number, targetYear: number) => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError('');

    try {
      const response = await budgetAPI.getBudgets({ month: targetMonth, year: targetYear });

      if (requestId !== requestRef.current) return;

      setBudgets(Array.isArray(response.data) ? response.data : response.data.budgets || []);
    } catch (loadError) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(loadError, 'Unable to load budgets. Please try again.'));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBudgets(month, year);
  }, [loadBudgets, month, year]);

  const openCreate = () => {
    setEditingBudget(null);
    setFormOpen(true);
  };

  const openEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingBudget(null);
  };

  const handleSaved = () => {
    closeForm();
    loadBudgets(month, year);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      await budgetAPI.deleteBudget(deleteTarget._id);
      toast.success('Budget deleted', `${deleteTarget.category} budget was removed.`);
      setDeleteTarget(null);
      loadBudgets(month, year);
    } catch (deleteError) {
      toast.error('Could not delete budget', getErrorMessage(deleteError, 'Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  const summary = useMemo(() => {
    const totalBudgeted = budgets.reduce((sum, b) => sum + (b.amount || 0), 0);
    const totalSpent = budgets.reduce((sum, b) => sum + (b.spent ?? 0), 0);
    const exceeded = budgets.filter((b) => b.isExceeded).length;
    const nearLimit = budgets.filter((b) => {
      const p = b.percentage ?? 0;
      return !b.isExceeded && p >= NEAR_LIMIT_THRESHOLD;
    }).length;

    return { totalBudgeted, totalSpent, remaining: totalBudgeted - totalSpent, exceeded, nearLimit };
  }, [budgets]);

  const periodLabel = `${MONTH_NAMES[month - 1]} ${year}`;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Planning"
        title="Budgets"
        description="Monthly spending limits per category, tracked against your real expenses."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add budget
          </Button>
        }
      />

      <section
        className="card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end"
        aria-label="Budget period"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <CalendarDays aria-hidden="true" className="h-4 w-4 text-muted" />
          Budget period
        </div>
        <Select
          label="Month"
          value={String(month)}
          onChange={(event) => setMonth(Number(event.target.value))}
          containerClassName="sm:w-40"
        >
          {MONTH_NAMES.map((name, index) => (
            <option key={name} value={index + 1}>
              {name}
            </option>
          ))}
        </Select>
        <Select
          label="Year"
          value={String(year)}
          onChange={(event) => setYear(Number(event.target.value))}
          containerClassName="sm:w-32"
        >
          {YEAR_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </Select>
        <p className="text-xs text-muted sm:ml-auto sm:pb-2.5">
          Showing budgets for {periodLabel}
        </p>
      </section>

      {error ? (
        <Alert tone="error" title="Could not load budgets">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => loadBudgets(month, year)}>
            Try again
          </Button>
        </Alert>
      ) : loading && budgets.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((item) => (
            <div key={item} className="card space-y-4 p-5">
              <div className="skeleton h-4 w-1/3" />
              <div className="skeleton h-2.5 w-full rounded-full" />
              <div className="grid grid-cols-3 gap-2">
                <div className="skeleton h-8" />
                <div className="skeleton h-8" />
                <div className="skeleton h-8" />
              </div>
            </div>
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <section className="card p-4 sm:p-6">
          <EmptyState
            icon={PiggyBank}
            title={`No budgets for ${periodLabel}`}
            description="Set a monthly limit for a spending category and this page will track how much of it you've used."
            action={
              <Button onClick={openCreate}>
                <Plus aria-hidden="true" className="h-4 w-4" />
                Add your first budget
              </Button>
            }
          />
        </section>
      ) : (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Budget summary">
            <SummaryStat label="Total budgeted" value={formatCurrency(summary.totalBudgeted, currency)} />
            <SummaryStat label="Total spent" value={formatCurrency(summary.totalSpent, currency)} />
            <SummaryStat
              label="Remaining"
              value={formatCurrency(summary.remaining, currency)}
              hint={summary.remaining < 0 ? 'Over budget overall' : 'Across all categories'}
            />
            <SummaryStat
              label="Needs attention"
              value={`${summary.exceeded + summary.nearLimit}`}
              hint={
                summary.exceeded + summary.nearLimit === 0
                  ? 'All budgets on track'
                  : `${summary.exceeded} exceeded · ${summary.nearLimit} near limit`
              }
            />
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Budget list">
            {budgets.map((budget) => (
              <BudgetCard
                key={budget._id}
                budget={budget}
                currency={currency}
                onEdit={() => openEdit(budget)}
                onDelete={() => setDeleteTarget(budget)}
              />
            ))}
          </section>
        </>
      )}

      {loading && budgets.length > 0 && (
        <p className="flex items-center justify-center gap-2 text-xs text-muted">
          <RefreshCw aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
          Updating budgets…
        </p>
      )}

      {formOpen && (
        <BudgetFormModal
          budget={editingBudget}
          currency={currency}
          defaultMonth={month}
          defaultYear={year}
          onClose={closeForm}
          onSaved={handleSaved}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this budget?"
          description={`The ${deleteTarget.category} budget for ${MONTH_NAMES[(deleteTarget.month ?? 1) - 1]} ${deleteTarget.year} will be permanently removed.`}
          confirmLabel="Delete budget"
          loading={deleting}
          onConfirm={handleDelete}
          onClose={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        />
      )}
    </div>
  );
};

export default Budgets;
