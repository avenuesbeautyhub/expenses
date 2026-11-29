import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CreditCard,
  Edit3,
  Eye,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  SearchX,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { expenseAPI } from '../services/api';
import { Expense, EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Field';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Alert } from '../components/ui/Alert';
import { Pagination } from '../components/ui/Pagination';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Tooltip } from '../components/ui/Tooltip';
import Modal from '../components/Modal';
import {
  formatCurrency,
  formatDate,
  getErrorMessage,
  toDateInputValue,
  todayInputValue,
} from '../utils/format';

type SortValue = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc';

interface ExpenseFilters {
  search: string;
  category: string;
  paymentMethod: string;
  startDate: string;
  endDate: string;
  sort: SortValue;
}

const PAGE_SIZE = 20;

const DEFAULT_FILTERS: ExpenseFilters = {
  search: '',
  category: '',
  paymentMethod: '',
  startDate: '',
  endDate: '',
  sort: 'date-desc',
};

const SORT_OPTIONS: Array<{ value: SortValue; label: string }> = [
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Highest amount' },
  { value: 'amount-asc', label: 'Lowest amount' },
];

const FilterChip: React.FC<{ label: string; onRemove: () => void }> = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-elevated px-2.5 py-1 text-xs font-medium text-ink">
    {label}
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
      className="rounded-full p-0.5 text-muted transition-colors hover:bg-surface hover:text-ink"
    >
      <X aria-hidden="true" className="h-3 w-3" />
    </button>
  </span>
);

const ListSkeleton: React.FC = () => (
  <div aria-hidden="true" className="divide-y divide-line">
    {[0, 1, 2, 3, 4, 5].map((item) => (
      <div key={item} className="flex items-center gap-4 px-4 py-4 sm:px-6">
        <div className="skeleton h-9 w-9 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="skeleton h-3.5 w-1/3" />
          <div className="skeleton h-3 w-1/4" />
        </div>
        <div className="skeleton h-4 w-20" />
      </div>
    ))}
  </div>
);

const ExpenseFormModal: React.FC<{
  expense: Expense | null;
  currency: string;
  onClose: () => void;
  onSaved: (mode: 'create' | 'update') => void;
}> = ({ expense, currency, onClose, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState({
    title: expense?.title ?? '',
    amount: expense ? String(expense.amount) : '',
    category: expense?.category ?? EXPENSE_CATEGORIES[0],
    date: expense ? toDateInputValue(expense.date) : todayInputValue(),
    paymentMethod: expense?.paymentMethod ?? PAYMENT_METHODS[0],
    notes: expense?.notes ?? '',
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

    if (!form.title.trim()) next.title = 'Enter a title for this expense.';
    if (!form.amount.trim() || !Number.isFinite(amount) || amount <= 0) {
      next.amount = 'Enter an amount greater than zero.';
    }
    if (!form.date) next.date = 'Choose a date.';
    if (!form.category) next.category = 'Choose a category.';
    if (!form.paymentMethod) next.paymentMethod = 'Choose a payment method.';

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
        title: form.title.trim(),
        amount: Number(form.amount),
        category: form.category,
        date: form.date,
        paymentMethod: form.paymentMethod,
        notes: form.notes.trim() || undefined,
      };

      if (expense) {
        await expenseAPI.updateExpense(expense._id, payload);
        toast.success('Expense updated', `${payload.title} was saved.`);
      } else {
        await expenseAPI.createExpense(payload);
        toast.success('Expense added', `${payload.title} was recorded.`);
      }

      onSaved(expense ? 'update' : 'create');
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to save this expense. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title={expense ? 'Edit expense' : 'Add an expense'}
      description={
        expense
          ? 'Update the details below. Changes are saved to this account.'
          : 'Record an outflow with its category, date and payment method.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" loading={saving}>
            {expense ? 'Save changes' : 'Add expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <Input
          label="Title"
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          placeholder="e.g. Weekly groceries"
          error={errors.title}
          autoFocus
          required
          disabled={saving}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Amount"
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

          <Input
            label="Date"
            type="date"
            value={form.date}
            onChange={(event) => update('date', event.target.value)}
            error={errors.date}
            required
            disabled={saving}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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

          <Select
            label="Payment method"
            value={form.paymentMethod}
            onChange={(event) => update('paymentMethod', event.target.value)}
            error={errors.paymentMethod}
            required
            disabled={saving}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </Select>
        </div>

        <Textarea
          label="Notes"
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          placeholder="Optional details, context or a receipt reference."
          rows={3}
          disabled={saving}
        />
      </form>
    </Modal>
  );
};

const ExpenseDetailModal: React.FC<{
  expense: Expense;
  currency: string;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}> = ({ expense, currency, onClose, onEdit, onDelete }) => (
  <Modal
    onClose={onClose}
    title="Expense details"
    description={formatDate(expense.date)}
    size="md"
    footer={
      <>
        <Button
          variant="ghost"
          onClick={onDelete}
          className="text-danger hover:bg-danger-soft hover:text-danger sm:mr-auto"
        >
          <Trash2 aria-hidden="true" className="h-4 w-4" />
          Delete
        </Button>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button onClick={onEdit}>
          <Edit3 aria-hidden="true" className="h-4 w-4" />
          Edit expense
        </Button>
      </>
    }
  >
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Amount</p>
          <p className="numeric mt-1 text-3xl font-semibold tracking-tight text-danger">
            −{formatCurrency(expense.amount, currency)}
          </p>
          <p className="mt-1 text-sm font-semibold text-ink">{expense.title}</p>
        </div>
        <Badge tone="accent">{expense.category}</Badge>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-elevated/50 p-3">
          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Date</dt>
          <dd className="mt-1 text-sm font-semibold text-ink">{formatDate(expense.date)}</dd>
        </div>
        <div className="rounded-xl border border-line bg-elevated/50 p-3">
          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
            Payment method
          </dt>
          <dd className="mt-1 flex items-center gap-2 text-sm font-semibold text-ink">
            <CreditCard aria-hidden="true" className="h-4 w-4 text-muted" />
            {expense.paymentMethod}
          </dd>
        </div>
      </dl>

      {expense.notes && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Notes</p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-muted">
            {expense.notes}
          </p>
        </div>
      )}

      <p className="border-t border-line pt-4 text-xs text-muted">
        Recorded {formatDate(expense.createdAt)} · Updated {formatDate(expense.updatedAt)}
      </p>
    </div>
  </Modal>
);

const Expenses: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<ExpenseFilters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [showDates, setShowDates] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    pages: 0,
  });
  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [detailExpense, setDetailExpense] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = searchInput.trim();
      setFilters((current) =>
        current.search === trimmed ? current : { ...current, search: trimmed }
      );
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadExpenses = useCallback(
    async (targetPage: number) => {
      const requestId = ++requestRef.current;
      setLoading(true);
      setError('');

      const [sortBy, sortOrder] = filters.sort.split('-');

      try {
        const response = await expenseAPI.getExpenses({
          page: targetPage,
          limit: PAGE_SIZE,
          search: filters.search || undefined,
          category: filters.category || undefined,
          paymentMethod: filters.paymentMethod || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          sortBy,
          sortOrder,
        });

        if (requestId !== requestRef.current) return;

        setExpenses(response.data.expenses || []);
        setPagination(
          response.data.pagination || {
            page: targetPage,
            limit: PAGE_SIZE,
            total: 0,
            pages: 0,
          }
        );
      } catch (loadError) {
        if (requestId !== requestRef.current) return;
        setError(getErrorMessage(loadError, 'Unable to load expenses. Please try again.'));
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadExpenses(page);
  }, [loadExpenses, page]);

  const updateFilter = (key: keyof ExpenseFilters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchInput('');
    setPage(1);
  };

  const activeFilterCount = [
    filters.search,
    filters.category,
    filters.paymentMethod,
    filters.startDate,
    filters.endDate,
  ].filter(Boolean).length;
  const hasFilters = activeFilterCount > 0;

  const pageTotal = useMemo(
    () => expenses.reduce((sum, expense) => sum + expense.amount, 0),
    [expenses]
  );
  const largestExpense = useMemo(
    () => expenses.reduce((largest, expense) => Math.max(largest, expense.amount), 0),
    [expenses]
  );

  const openCreate = () => {
    setEditingExpense(null);
    setFormOpen(true);
  };

  const openEdit = (expense: Expense) => {
    setDetailExpense(null);
    setEditingExpense(expense);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingExpense(null);
  };

  const handleSaved = (mode: 'create' | 'update') => {
    closeForm();

    if (mode === 'create') {
      if (page === 1) {
        loadExpenses(1);
      } else {
        setPage(1);
      }
      return;
    }

    loadExpenses(page);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      await expenseAPI.deleteExpense(deleteTarget._id);
      toast.success('Expense deleted', `${deleteTarget.title} was removed.`);
      setDeleteTarget(null);

      if (expenses.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        loadExpenses(page);
      }
    } catch (deleteError) {
      toast.error('Could not delete expense', getErrorMessage(deleteError, 'Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Spending"
        title="Expenses"
        description="Every outflow in one place — searchable, filterable and scoped to your account."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add expense
          </Button>
        }
      />

      <section className="card p-4 sm:p-5" aria-label="Expense filters">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap xl:flex-nowrap xl:items-end">
          <Input
            label="Search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search title or notes"
            containerClassName="sm:min-w-[240px] sm:flex-1"
            leading={<Search aria-hidden="true" className="ml-2 h-4 w-4 text-muted" />}
          />

          <Select
            label="Category"
            value={filters.category}
            onChange={(event) => updateFilter('category', event.target.value)}
            containerClassName="sm:w-40 xl:w-44"
          >
            <option value="">All categories</option>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>

          <Select
            label="Payment"
            value={filters.paymentMethod}
            onChange={(event) => updateFilter('paymentMethod', event.target.value)}
            containerClassName="xl:w-44"
          >
            <option value="">All methods</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </Select>

          <Select
            label="Sort"
            value={filters.sort}
            onChange={(event) => updateFilter('sort', event.target.value)}
            containerClassName="xl:w-44"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>

          <Button
            variant="outline"
            onClick={() => setShowDates((current) => !current)}
            aria-expanded={showDates}
            className="xl:mb-0"
          >
            <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
            {showDates ? 'Hide dates' : 'Dates'}
            {(filters.startDate || filters.endDate) && (
              <span className="ml-1 rounded-full bg-primary-soft px-1.5 py-0.5 text-[10px] font-bold text-primary-strong">
                {Number(Boolean(filters.startDate)) + Number(Boolean(filters.endDate))}
              </span>
            )}
          </Button>
        </div>

        {showDates && (
          <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 xl:grid-cols-4">
            <Input
              label="From"
              type="date"
              value={filters.startDate}
              onChange={(event) => updateFilter('startDate', event.target.value)}
            />
            <Input
              label="To"
              type="date"
              value={filters.endDate}
              onChange={(event) => updateFilter('endDate', event.target.value)}
            />
            <div className="flex items-end">
              <Button
                variant="ghost"
                onClick={() => {
                  updateFilter('startDate', '');
                  updateFilter('endDate', '');
                }}
                disabled={!filters.startDate && !filters.endDate}
              >
                Clear dates
              </Button>
            </div>
          </div>
        )}

        {hasFilters && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
            {filters.search && (
              <FilterChip
                label={`Search: “${filters.search}”`}
                onRemove={() => {
                  setSearchInput('');
                  updateFilter('search', '');
                }}
              />
            )}
            {filters.category && (
              <FilterChip
                label={`Category: ${filters.category}`}
                onRemove={() => updateFilter('category', '')}
              />
            )}
            {filters.paymentMethod && (
              <FilterChip
                label={`Payment: ${filters.paymentMethod}`}
                onRemove={() => updateFilter('paymentMethod', '')}
              />
            )}
            {filters.startDate && (
              <FilterChip
                label={`From: ${formatDate(filters.startDate)}`}
                onRemove={() => updateFilter('startDate', '')}
              />
            )}
            {filters.endDate && (
              <FilterChip
                label={`To: ${formatDate(filters.endDate)}`}
                onRemove={() => updateFilter('endDate', '')}
              />
            )}
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear all
            </Button>
          </div>
        )}
      </section>

      <section className="card overflow-hidden" aria-label="Expense list">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-ink">All expenses</h2>
            <p className="mt-0.5 text-xs text-muted">
              {pagination.total} {pagination.total === 1 ? 'record' : 'records'} ·{' '}
              {formatCurrency(pageTotal, currency)} on this page
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            {loading ? (
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                Updating…
              </span>
            ) : (
              expenses.length > 0 && (
                <span>Largest on page {formatCurrency(largestExpense, currency)}</span>
              )
            )}
          </div>
        </div>

        {error ? (
          <div className="p-4 sm:p-6">
            <Alert tone="error" title="Could not load expenses">
              <p>{error}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => loadExpenses(page)}>
                Try again
              </Button>
            </Alert>
          </div>
        ) : loading && expenses.length === 0 ? (
          <ListSkeleton />
        ) : expenses.length === 0 ? (
          <div className="p-4 sm:p-6">
            {hasFilters ? (
              <EmptyState
                icon={SearchX}
                title="No expenses match these filters"
                description="Try a different search, widen the dates or clear the filters to see more."
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Receipt}
                title="No expenses yet"
                description="Record your first outflow and it will appear here with its category, date and payment method."
                action={
                  <Button onClick={openCreate}>
                    <Plus aria-hidden="true" className="h-4 w-4" />
                    Add your first expense
                  </Button>
                }
              />
            )}
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line bg-elevated/40 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                    <th className="px-4 py-3 sm:px-6">Expense</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right sm:px-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {expenses.map((expense) => (
                    <tr key={expense._id} className="group transition-colors hover:bg-elevated/40">
                      <td className="px-4 py-3.5 sm:px-6">
                        <button
                          type="button"
                          onClick={() => setDetailExpense(expense)}
                          className="block max-w-xs text-left"
                        >
                          <p className="truncate font-semibold text-ink transition-colors group-hover:text-primary">
                            {expense.title}
                          </p>
                          {expense.notes && (
                            <p className="mt-0.5 truncate text-xs text-muted">{expense.notes}</p>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone="accent">{expense.category}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-muted">{expense.paymentMethod}</td>
                      <td className="px-4 py-3.5 text-sm text-muted">{formatDate(expense.date)}</td>
                      <td className="numeric px-4 py-3.5 text-right text-sm font-semibold text-danger">
                        −{formatCurrency(expense.amount, currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right sm:px-6">
                        <div className="flex justify-end gap-1">
                          <Tooltip label="View details">
                            <button
                              type="button"
                              onClick={() => setDetailExpense(expense)}
                              aria-label={`View ${expense.title}`}
                              className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
                            >
                              <Eye aria-hidden="true" className="h-4 w-4" />
                            </button>
                          </Tooltip>
                          <Tooltip label="Edit expense">
                            <button
                              type="button"
                              onClick={() => openEdit(expense)}
                              aria-label={`Edit ${expense.title}`}
                              className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
                            >
                              <Edit3 aria-hidden="true" className="h-4 w-4" />
                            </button>
                          </Tooltip>
                          <Tooltip label="Delete expense">
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(expense)}
                              aria-label={`Delete ${expense.title}`}
                              className="rounded-lg p-2 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                            >
                              <Trash2 aria-hidden="true" className="h-4 w-4" />
                            </button>
                          </Tooltip>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line md:hidden">
              {expenses.map((expense) => (
                <article key={expense._id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Badge tone="accent">{expense.category}</Badge>
                      <button
                        type="button"
                        onClick={() => setDetailExpense(expense)}
                        className="mt-2 block text-left text-sm font-semibold text-ink"
                      >
                        {expense.title}
                      </button>
                      {expense.notes && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                          {expense.notes}
                        </p>
                      )}
                    </div>
                    <p className="numeric shrink-0 text-sm font-semibold text-danger">
                      −{formatCurrency(expense.amount, currency)}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span>
                      {formatDate(expense.date)} · {expense.paymentMethod}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailExpense(expense)}
                        aria-label={`View ${expense.title}`}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-ink"
                      >
                        <Eye aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(expense)}
                        aria-label={`Edit ${expense.title}`}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-ink"
                      >
                        <Edit3 aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(expense)}
                        aria-label={`Delete ${expense.title}`}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <Pagination
          page={pagination.page}
          pages={pagination.pages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
          itemLabel="expenses"
        />
      </section>

      {formOpen && (
        <ExpenseFormModal
          expense={editingExpense}
          currency={currency}
          onClose={closeForm}
          onSaved={handleSaved}
        />
      )}

      {detailExpense && (
        <ExpenseDetailModal
          expense={detailExpense}
          currency={currency}
          onClose={() => setDetailExpense(null)}
          onEdit={() => openEdit(detailExpense)}
          onDelete={() => {
            setDetailExpense(null);
            setDeleteTarget(detailExpense);
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this expense?"
          description={`“${deleteTarget.title}” will be permanently removed from your records.`}
          confirmLabel="Delete expense"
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

export default Expenses;
