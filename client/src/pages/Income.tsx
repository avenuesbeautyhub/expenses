import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Edit3,
  Eye,
  Landmark,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { incomeAPI } from '../services/api';
import { Income, INCOME_SOURCES } from '../types';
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

interface IncomeFilters {
  search: string;
  source: string;
  startDate: string;
  endDate: string;
  sort: SortValue;
}

const PAGE_SIZE = 20;

const DEFAULT_FILTERS: IncomeFilters = {
  search: '',
  source: '',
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

const IncomeFormModal: React.FC<{
  income: Income | null;
  currency: string;
  onClose: () => void;
  onSaved: (mode: 'create' | 'update') => void;
}> = ({ income, currency, onClose, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState({
    title: income?.title ?? '',
    amount: income ? String(income.amount) : '',
    source: income?.source ?? INCOME_SOURCES[0],
    date: income ? toDateInputValue(income.date) : todayInputValue(),
    notes: income?.notes ?? '',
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

    if (!form.title.trim()) next.title = 'Enter a title for this income.';
    if (!form.amount.trim() || !Number.isFinite(amount) || amount <= 0) {
      next.amount = 'Enter an amount greater than zero.';
    }
    if (!form.date) next.date = 'Choose a date.';
    if (!form.source) next.source = 'Choose a source.';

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
        source: form.source,
        date: form.date,
        notes: form.notes.trim() || undefined,
      };

      if (income) {
        await incomeAPI.updateIncome(income._id, payload);
        toast.success('Income updated', `${payload.title} was saved.`);
      } else {
        await incomeAPI.createIncome(payload);
        toast.success('Income added', `${payload.title} was recorded.`);
      }

      onSaved(income ? 'update' : 'create');
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to save this income. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title={income ? 'Edit income' : 'Add income'}
      description={
        income
          ? 'Update the details below. Changes are saved to this account.'
          : 'Record an inflow with its source, date and notes.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="income-form" loading={saving}>
            {income ? 'Save changes' : 'Add income'}
          </Button>
        </>
      }
    >
      <form id="income-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <Input
          label="Title"
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          placeholder="e.g. Monthly salary"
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

        <Select
          label="Source"
          value={form.source}
          onChange={(event) => update('source', event.target.value)}
          error={errors.source}
          required
          disabled={saving}
        >
          {INCOME_SOURCES.map((source) => (
            <option key={source} value={source}>
              {source}
            </option>
          ))}
        </Select>

        <Textarea
          label="Notes"
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          placeholder="Optional details or context."
          rows={3}
          disabled={saving}
        />
      </form>
    </Modal>
  );
};

const IncomeDetailModal: React.FC<{
  income: Income;
  currency: string;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}> = ({ income, currency, onClose, onEdit, onDelete }) => (
  <Modal
    onClose={onClose}
    title="Income details"
    description={formatDate(income.date)}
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
          Edit income
        </Button>
      </>
    }
  >
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Amount</p>
          <p className="numeric mt-1 text-3xl font-semibold tracking-tight text-success">
            +{formatCurrency(income.amount, currency)}
          </p>
          <p className="mt-1 text-sm font-semibold text-ink">{income.title}</p>
        </div>
        <Badge tone="success">{income.source}</Badge>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-elevated/50 p-3">
          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Date</dt>
          <dd className="mt-1 text-sm font-semibold text-ink">{formatDate(income.date)}</dd>
        </div>
        <div className="rounded-xl border border-line bg-elevated/50 p-3">
          <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Source</dt>
          <dd className="mt-1 flex items-center gap-2 text-sm font-semibold text-ink">
            <Landmark aria-hidden="true" className="h-4 w-4 text-muted" />
            {income.source}
          </dd>
        </div>
      </dl>

      {income.notes && (
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Notes</p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-muted">
            {income.notes}
          </p>
        </div>
      )}

      <p className="border-t border-line pt-4 text-xs text-muted">
        Recorded {formatDate(income.createdAt)} · Updated {formatDate(income.updatedAt)}
      </p>
    </div>
  </Modal>
);

const IncomePage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const [incomeList, setIncomeList] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<IncomeFilters>(DEFAULT_FILTERS);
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
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [detailIncome, setDetailIncome] = useState<Income | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Income | null>(null);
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

  const loadIncome = useCallback(
    async (targetPage: number) => {
      const requestId = ++requestRef.current;
      setLoading(true);
      setError('');

      const [sortBy, sortOrder] = filters.sort.split('-');

      try {
        const response = await incomeAPI.getIncome({
          page: targetPage,
          limit: PAGE_SIZE,
          search: filters.search || undefined,
          source: filters.source || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          sortBy,
          sortOrder,
        });

        if (requestId !== requestRef.current) return;

        setIncomeList(response.data.income || []);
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
        setError(getErrorMessage(loadError, 'Unable to load income. Please try again.'));
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadIncome(page);
  }, [loadIncome, page]);

  const updateFilter = (key: keyof IncomeFilters, value: string) => {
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
    filters.source,
    filters.startDate,
    filters.endDate,
  ].filter(Boolean).length;
  const hasFilters = activeFilterCount > 0;

  const pageTotal = useMemo(
    () => incomeList.reduce((sum, entry) => sum + entry.amount, 0),
    [incomeList]
  );
  const largestIncome = useMemo(
    () => incomeList.reduce((largest, entry) => Math.max(largest, entry.amount), 0),
    [incomeList]
  );

  const openCreate = () => {
    setEditingIncome(null);
    setFormOpen(true);
  };

  const openEdit = (entry: Income) => {
    setDetailIncome(null);
    setEditingIncome(entry);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingIncome(null);
  };

  const handleSaved = (mode: 'create' | 'update') => {
    closeForm();

    if (mode === 'create') {
      if (page === 1) {
        loadIncome(1);
      } else {
        setPage(1);
      }
      return;
    }

    loadIncome(page);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      await incomeAPI.deleteIncome(deleteTarget._id);
      toast.success('Income deleted', `${deleteTarget.title} was removed.`);
      setDeleteTarget(null);

      if (incomeList.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        loadIncome(page);
      }
    } catch (deleteError) {
      toast.error('Could not delete income', getErrorMessage(deleteError, 'Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Earnings"
        title="Income"
        description="Every inflow in one place — searchable, filterable and scoped to your account."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add income
          </Button>
        }
      />

      <section className="card p-4 sm:p-5" aria-label="Income filters">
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
            label="Source"
            value={filters.source}
            onChange={(event) => updateFilter('source', event.target.value)}
            containerClassName="sm:w-40 xl:w-44"
          >
            <option value="">All sources</option>
            {INCOME_SOURCES.map((source) => (
              <option key={source} value={source}>
                {source}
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
            {filters.source && (
              <FilterChip
                label={`Source: ${filters.source}`}
                onRemove={() => updateFilter('source', '')}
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

      <section className="card overflow-hidden" aria-label="Income list">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-ink">All income</h2>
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
              incomeList.length > 0 && (
                <span>Largest on page {formatCurrency(largestIncome, currency)}</span>
              )
            )}
          </div>
        </div>

        {error ? (
          <div className="p-4 sm:p-6">
            <Alert tone="error" title="Could not load income">
              <p>{error}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => loadIncome(page)}>
                Try again
              </Button>
            </Alert>
          </div>
        ) : loading && incomeList.length === 0 ? (
          <ListSkeleton />
        ) : incomeList.length === 0 ? (
          <div className="p-4 sm:p-6">
            {hasFilters ? (
              <EmptyState
                icon={SearchX}
                title="No income matches these filters"
                description="Try a different search, widen the dates or clear the filters to see more."
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Banknote}
                title="No income recorded yet"
                description="Add your first inflow and it will appear here with its source, date and notes."
                action={
                  <Button onClick={openCreate}>
                    <Plus aria-hidden="true" className="h-4 w-4" />
                    Add your first income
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
                    <th className="px-4 py-3 sm:px-6">Income</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right sm:px-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {incomeList.map((entry) => (
                    <tr key={entry._id} className="group transition-colors hover:bg-elevated/40">
                      <td className="px-4 py-3.5 sm:px-6">
                        <button
                          type="button"
                          onClick={() => setDetailIncome(entry)}
                          className="block max-w-xs text-left"
                        >
                          <p className="truncate font-semibold text-ink transition-colors group-hover:text-primary">
                            {entry.title}
                          </p>
                          {entry.notes && (
                            <p className="mt-0.5 truncate text-xs text-muted">{entry.notes}</p>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone="success">{entry.source}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-muted">{formatDate(entry.date)}</td>
                      <td className="numeric px-4 py-3.5 text-right text-sm font-semibold text-success">
                        +{formatCurrency(entry.amount, currency)}
                      </td>
                      <td className="px-4 py-3.5 text-right sm:px-6">
                        <div className="flex justify-end gap-1">
                          <Tooltip label="View details">
                            <button
                              type="button"
                              onClick={() => setDetailIncome(entry)}
                              aria-label={`View ${entry.title}`}
                              className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
                            >
                              <Eye aria-hidden="true" className="h-4 w-4" />
                            </button>
                          </Tooltip>
                          <Tooltip label="Edit income">
                            <button
                              type="button"
                              onClick={() => openEdit(entry)}
                              aria-label={`Edit ${entry.title}`}
                              className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
                            >
                              <Edit3 aria-hidden="true" className="h-4 w-4" />
                            </button>
                          </Tooltip>
                          <Tooltip label="Delete income">
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(entry)}
                              aria-label={`Delete ${entry.title}`}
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
              {incomeList.map((entry) => (
                <article key={entry._id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Badge tone="success">{entry.source}</Badge>
                      <button
                        type="button"
                        onClick={() => setDetailIncome(entry)}
                        className="mt-2 block text-left text-sm font-semibold text-ink"
                      >
                        {entry.title}
                      </button>
                      {entry.notes && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                          {entry.notes}
                        </p>
                      )}
                    </div>
                    <p className="numeric shrink-0 text-sm font-semibold text-success">
                      +{formatCurrency(entry.amount, currency)}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span>{formatDate(entry.date)}</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailIncome(entry)}
                        aria-label={`View ${entry.title}`}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-ink"
                      >
                        <Eye aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(entry)}
                        aria-label={`Edit ${entry.title}`}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-ink"
                      >
                        <Edit3 aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(entry)}
                        aria-label={`Delete ${entry.title}`}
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
          itemLabel="income entries"
        />
      </section>

      {formOpen && (
        <IncomeFormModal
          income={editingIncome}
          currency={currency}
          onClose={closeForm}
          onSaved={handleSaved}
        />
      )}

      {detailIncome && (
        <IncomeDetailModal
          income={detailIncome}
          currency={currency}
          onClose={() => setDetailIncome(null)}
          onEdit={() => openEdit(detailIncome)}
          onDelete={() => {
            setDetailIncome(null);
            setDeleteTarget(detailIncome);
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this income?"
          description={`“${deleteTarget.title}” will be permanently removed from your records.`}
          confirmLabel="Delete income"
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

export default IncomePage;
