import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Download,
  Edit3,
  Eye,
  FileJson,
  FileText,
  CircleDollarSign,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { debtAPI } from '../services/api';
import { Debt } from '../types';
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
  computePersonSummary,
  debtKind,
  DEBT_KIND_LABELS,
  DEBT_STATUS_LABELS,
  debtRepaid,
  debtRemaining,
  PersonDebtSummary,
} from '../utils/debts';
import {
  downloadDebtJson,
  downloadDebtPdf,
  fetchAllDebts,
} from '../utils/debtExport';
import {
  formatCurrency,
  formatDate,
  getErrorMessage,
  toDateInputValue,
  todayInputValue,
} from '../utils/format';

type SortValue = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc' | 'dueDate-asc';

interface DebtFilters {
  search: string;
  type: string;
  status: string;
  sort: SortValue;
}

const PAGE_SIZE = 20;

const DEBT_TYPES = [
  { value: 'borrow', label: 'Borrowed' },
  { value: 'lend', label: 'Lent' },
  { value: 'return', label: 'Repayment' },
] as const;

const DEBT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'partially_returned', label: 'Partially returned' },
  { value: 'returned', label: 'Returned' },
] as const;

const DEFAULT_FILTERS: DebtFilters = {
  search: '',
  type: '',
  status: '',
  sort: 'date-desc',
};

const SORT_OPTIONS: Array<{ value: SortValue; label: string }> = [
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc', label: 'Oldest first' },
  { value: 'amount-desc', label: 'Highest amount' },
  { value: 'amount-asc', label: 'Lowest amount' },
  { value: 'dueDate-asc', label: 'Soonest due' },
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

const kindBadgeTone = (debt: Debt): 'danger' | 'primary' | 'success' => {
  const kind = debtKind(debt);
  if (kind === 'borrow') return 'danger';
  if (kind === 'lend') return 'primary';
  return 'success';
};

const statusBadgeTone = (status: Debt['status']): 'warning' | 'primary' | 'success' => {
  if (status === 'pending') return 'warning';
  if (status === 'partially_returned') return 'primary';
  return 'success';
};

const KindIcon: React.FC<{ debt: Debt; className?: string }> = ({ debt, className }) => {
  const kind = debtKind(debt);
  const cls = className ?? 'h-4 w-4';
  if (kind === 'borrow') return <ArrowDownLeft aria-hidden="true" className={cls} />;
  if (kind === 'lend') return <ArrowUpRight aria-hidden="true" className={cls} />;
  return <RotateCcw aria-hidden="true" className={cls} />;
};

const ExportMenu: React.FC<{
  disabled: boolean;
  exporting: 'json' | 'pdf' | null;
  onExportJson: () => void;
  onExportPdf: () => void;
}> = ({ disabled, exporting, onExportJson, onExportPdf }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <Button
        variant="outline"
        onClick={() => setOpen((current) => !current)}
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        {exporting ? (
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          <Download aria-hidden="true" className="h-4 w-4" />
        )}
        Export
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-elevated shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            disabled={exporting !== null}
            onClick={() => {
              setOpen(false);
              onExportJson();
            }}
            className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface disabled:opacity-50"
          >
            <FileJson aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold text-ink">Download JSON backup</span>
              <span className="mt-0.5 block text-xs text-muted">
                All debt records as a readable .json file.
              </span>
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={exporting !== null}
            onClick={() => {
              setOpen(false);
              onExportPdf();
            }}
            className="flex w-full items-start gap-3 border-t border-line px-4 py-3 text-left transition-colors hover:bg-surface disabled:opacity-50"
          >
            <FileText aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              <span className="block text-sm font-semibold text-ink">Download PDF report</span>
              <span className="mt-0.5 block text-xs text-muted">
                Printable A4 summary and records, generated on this device.
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

const DebtFormModal: React.FC<{
  debt: Debt | null;
  existingDebts: Debt[];
  currency: string;
  onClose: () => void;
  onSaved: (mode: 'create' | 'update') => void;
}> = ({ debt, existingDebts, currency, onClose, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState({
    title: debt?.title ?? '',
    amount: debt ? String(debt.amount) : '',
    type: (debt?.type ?? 'borrow') as 'borrow' | 'lend' | 'return',
    personName: debt?.personName ?? '',
    date: debt ? toDateInputValue(debt.date) : todayInputValue(),
    dueDate: debt?.dueDate ? toDateInputValue(debt.dueDate) : '',
    notes: debt?.notes ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => {
    const uniqueNames = new Set<string>();
    existingDebts.forEach((d) => {
      if (form.type === 'return') {
        if (d.type === 'borrow' || d.type === 'lend') {
          uniqueNames.add(d.personName);
        }
      } else {
        uniqueNames.add(d.personName);
      }
    });
    return Array.from(uniqueNames).sort();
  }, [existingDebts, form.type]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

    if (!form.title.trim()) next.title = 'Enter a title for this entry.';
    if (!form.amount.trim() || !Number.isFinite(amount) || amount <= 0) {
      next.amount = 'Enter an amount greater than zero.';
    }
    if (!form.personName.trim()) next.personName = 'Enter the other person\u2019s name.';
    if (!form.date) next.date = 'Choose a date.';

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
        type: form.type,
        personName: form.personName.trim(),
        date: form.date,
        dueDate: form.dueDate || undefined,
        notes: form.notes.trim() || undefined,
      };

      if (debt) {
        await debtAPI.updateDebt(debt._id, payload);
        toast.success('Debt updated', `${payload.title} was saved.`);
      } else {
        await debtAPI.createDebt(payload);
        toast.success('Debt added', `${payload.title} was recorded.`);
      }

      onSaved(debt ? 'update' : 'create');
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to save this debt. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const filteredSuggestions = suggestions.filter((name) =>
    name.toLowerCase().includes(form.personName.toLowerCase())
  );

  return (
    <Modal
      onClose={onClose}
      title={debt ? 'Edit debt' : 'Add a debt'}
      description={
        debt
          ? 'Update the details below. Changes are saved to this account.'
          : 'Record money borrowed, lent or a repayment between you and another person.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="debt-form" loading={saving}>
            {debt ? 'Save changes' : 'Add debt'}
          </Button>
        </>
      }
    >
      <form id="debt-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Title"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder="e.g. Laptop loan"
            error={errors.title}
            autoFocus
            required
            disabled={saving}
          />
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Type"
            value={form.type}
            onChange={(event) => update('type', event.target.value)}
            disabled={saving}
          >
            <option value="borrow">Borrow — you owe them</option>
            <option value="lend">Lend — they owe you</option>
            <option value="return">Repayment</option>
          </Select>

          <div className="relative" ref={dropdownRef}>
            <Input
              label="Person"
              value={form.personName}
              onChange={(event) => {
                update('personName', event.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="e.g. Alex"
              error={errors.personName}
              required
              disabled={saving}
              autoComplete="off"
            />
            {showSuggestions && filteredSuggestions.length > 0 && (
              <ul className="absolute z-20 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-line bg-elevated py-1 shadow-lg">
                {filteredSuggestions.map((name) => (
                  <li key={name}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-surface"
                      onMouseDown={(event) => {
                        event.preventDefault();
                        setForm((current) => ({ ...current, personName: name }));
                        setShowSuggestions(false);
                      }}
                    >
                      <Users aria-hidden="true" className="h-3.5 w-3.5 text-muted" />
                      {name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Date"
            type="date"
            value={form.date}
            onChange={(event) => update('date', event.target.value)}
            error={errors.date}
            required
            disabled={saving}
          />
          <Input
            label="Due date"
            type="date"
            value={form.dueDate}
            onChange={(event) => update('dueDate', event.target.value)}
            disabled={saving}
          />
          <div />
        </div>

        <Textarea
          label="Notes"
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          placeholder="Optional context about this debt."
          rows={3}
          disabled={saving}
        />
      </form>
    </Modal>
  );
};

const ReturnModal: React.FC<{
  debt: Debt;
  currency: string;
  onClose: () => void;
  onSaved: () => void;
}> = ({ debt, currency, onClose, onSaved }) => {
  const toast = useToast();
  const remaining = debtRemaining(debt);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayInputValue());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const parsed = Number(amount);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError('');

    if (!amount.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (parsed > remaining) {
      setError(`Amount cannot exceed the remaining ${formatCurrency(remaining, currency)}.`);
      return;
    }

    setSaving(true);

    try {
      await debtAPI.returnDebt(debt._id, {
        returnedAmount: parsed,
        date,
        note: note.trim() || undefined,
      });
      toast.success('Repayment recorded', `${formatCurrency(parsed, currency)} on “${debt.title}”.`);
      onSaved();
    } catch (submitError) {
      setServerError(getErrorMessage(submitError, 'Unable to record this repayment.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title="Record a repayment"
      description={`Apply a payment toward “${debt.title}” with ${debt.personName}.`}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="debt-return-form" loading={saving}>
            Record repayment
          </Button>
        </>
      }
    >
      <form id="debt-return-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Total</dt>
            <dd className="numeric mt-1 text-sm font-semibold text-ink">
              {formatCurrency(debt.amount, currency)}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Repaid</dt>
            <dd className="numeric mt-1 text-sm font-semibold text-ink">
              {formatCurrency(debtRepaid(debt), currency)}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Remaining</dt>
            <dd className="numeric mt-1 text-sm font-semibold text-danger">
              {formatCurrency(remaining, currency)}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Person</dt>
            <dd className="mt-1 truncate text-sm font-semibold text-ink">{debt.personName}</dd>
          </div>
        </dl>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Amount repaid now"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              if (error) setError('');
            }}
            placeholder="0.00"
            error={error}
            required
            autoFocus
            disabled={saving}
            trailing={
              <span className="pr-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {currency}
              </span>
            }
          />
          <Input
            label="Payment date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
            disabled={saving}
          />
        </div>

        <Textarea
          label="Note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Optional — e.g. cash, UPI, partial payment."
          rows={2}
          disabled={saving}
        />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={saving || remaining <= 0}
          onClick={() => setAmount(String(remaining))}
        >
          Set to remaining balance
        </Button>
      </form>
    </Modal>
  );
};

const DebtDetailModal: React.FC<{
  debt: Debt;
  currency: string;
  onClose: () => void;
  onEdit: () => void;
  onRepay: () => void;
  onDelete: () => void;
}> = ({ debt, currency, onClose, onEdit, onRepay, onDelete }) => {
  const kind = debtKind(debt);
  const remaining = debtRemaining(debt);

  return (
    <Modal
      onClose={onClose}
      title="Debt details"
      description={formatDate(debt.date)}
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
          {debt.status !== 'returned' && (
            <Button variant="secondary" onClick={onRepay}>
              <CircleDollarSign aria-hidden="true" className="h-4 w-4" />
              Record repayment
            </Button>
          )}
          <Button onClick={onEdit}>
            <Edit3 aria-hidden="true" className="h-4 w-4" />
            Edit debt
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
              {DEBT_KIND_LABELS[kind]}
            </p>
            <p className="numeric mt-1 text-3xl font-semibold tracking-tight text-ink">
              {formatCurrency(debt.amount, currency)}
            </p>
            <p className="mt-1 text-sm font-semibold text-ink">{debt.title}</p>
            <p className="mt-0.5 text-sm text-muted">with {debt.personName}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge tone={kindBadgeTone(debt)}>{DEBT_KIND_LABELS[kind]}</Badge>
            <Badge tone={statusBadgeTone(debt.status)}>{DEBT_STATUS_LABELS[debt.status]}</Badge>
          </div>
        </div>

        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Repaid</dt>
            <dd className="numeric mt-1 text-sm font-semibold text-success">
              {formatCurrency(debtRepaid(debt), currency)}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Remaining</dt>
            <dd className="numeric mt-1 text-sm font-semibold text-danger">
              {formatCurrency(remaining, currency)}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Due date</dt>
            <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-ink">
              <CalendarClock aria-hidden="true" className="h-3.5 w-3.5 text-muted" />
              {debt.dueDate ? formatDate(debt.dueDate) : 'None'}
            </dd>
          </div>
        </dl>

        {debt.payments && debt.payments.length > 0 && (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
              Repayment history
            </p>
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
              {[...debt.payments]
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                .map((payment, index) => (
                  <li
                    key={index}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {formatCurrency(payment.amount, currency)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {formatDate(payment.date)}
                        {payment.note ? ` · ${payment.note}` : ''}
                      </p>
                    </div>
                    <Badge tone={kind === 'borrow' ? 'danger' : 'success'}>
                      {kind === 'borrow' ? 'Paid' : 'Received'}
                    </Badge>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {debt.notes && (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Notes</p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-muted">
              {debt.notes}
            </p>
          </div>
        )}

        <p className="border-t border-line pt-4 text-xs text-muted">
          Recorded {formatDate(debt.createdAt)} · Updated {formatDate(debt.updatedAt)}
        </p>
      </div>
    </Modal>
  );
};

const Debts: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const [debts, setDebts] = useState<Debt[]>([]);
  const [allDebts, setAllDebts] = useState<Debt[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<DebtFilters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [summaryFilter, setSummaryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: PAGE_SIZE, total: 0, pages: 0 });
  const [formOpen, setFormOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [returnTarget, setReturnTarget] = useState<Debt | null>(null);
  const [detailDebt, setDetailDebt] = useState<Debt | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Debt | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState<'json' | 'pdf' | null>(null);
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

  const loadDebts = useCallback(
    async (targetPage: number) => {
      const requestId = ++requestRef.current;
      setLoading(true);
      setError('');

      const [sortBy, sortOrder] = filters.sort.split('-');

      try {
        const response = await debtAPI.getDebts({
          page: targetPage,
          limit: PAGE_SIZE,
          search: filters.search || undefined,
          type: filters.type || undefined,
          status: filters.status || undefined,
          sortBy,
          sortOrder,
        });

        if (requestId !== requestRef.current) return;

        setDebts(response.data.debts || []);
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
        setError(getErrorMessage(loadError, 'Unable to load debts. Please try again.'));
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadDebts(page);
  }, [loadDebts, page]);

  const loadAllDebts = useCallback(async () => {
    setSummaryLoading(true);
    try {
      setAllDebts(await fetchAllDebts());
    } catch {
      // Summary is best-effort; the paginated list still works.
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllDebts();
  }, [loadAllDebts]);

  const refreshAll = useCallback(
    (targetPage?: number) => {
      loadDebts(targetPage ?? page);
      loadAllDebts();
    },
    [loadDebts, loadAllDebts, page]
  );

  const updateFilter = (key: keyof DebtFilters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchInput('');
    setPage(1);
  };

  const hasFilters =
    Boolean(filters.search) || Boolean(filters.type) || Boolean(filters.status);

  const personSummary = useMemo(() => computePersonSummary(allDebts), [allDebts]);

  const filteredSummaryEntries = useMemo(
    () =>
      Object.entries(personSummary).filter(([, data]) => {
        if (summaryFilter === 'owing') return data.net < 0;
        if (summaryFilter === 'owed') return data.net > 0;
        if (summaryFilter === 'settled') return data.net === 0;
        return true;
      }),
    [personSummary, summaryFilter]
  );

  const totals = useMemo(() => {
    let owedToYou = 0;
    let youOwe = 0;
    Object.values(personSummary).forEach((data: PersonDebtSummary) => {
      if (data.net > 0) owedToYou += data.net;
      else youOwe += Math.abs(data.net);
    });
    return { owedToYou, youOwe, outstanding: owedToYou - youOwe };
  }, [personSummary]);

  const openCreate = () => {
    setEditingDebt(null);
    setFormOpen(true);
  };

  const openEdit = (debt: Debt) => {
    setDetailDebt(null);
    setEditingDebt(debt);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingDebt(null);
  };

  const handleSaved = (mode: 'create' | 'update') => {
    closeForm();
    if (mode === 'create' && page !== 1) {
      setPage(1);
    } else {
      refreshAll(page);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      await debtAPI.deleteDebt(deleteTarget._id);
      toast.success('Debt deleted', `“${deleteTarget.title}” was removed.`);
      setDeleteTarget(null);

      if (debts.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        refreshAll(page);
      }
    } catch (deleteError) {
      toast.error('Could not delete debt', getErrorMessage(deleteError, 'Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleExportJson = async () => {
    setExporting('json');
    try {
      const all = await fetchAllDebts();
      downloadDebtJson(all, user);
      toast.success('JSON backup downloaded', `${all.length} debt records exported.`);
    } catch (exportError) {
      toast.error('Export failed', getErrorMessage(exportError, 'Unable to export debts.'));
    } finally {
      setExporting(null);
    }
  };

  const handleExportPdf = async () => {
    setExporting('pdf');
    try {
      const all = await fetchAllDebts();
      await downloadDebtPdf(all, { userName: user?.name, currency });
      toast.success('PDF report downloaded', `${all.length} debt records exported.`);
    } catch (exportError) {
      toast.error('Export failed', getErrorMessage(exportError, 'Unable to generate the PDF.'));
    } finally {
      setExporting(null);
    }
  };

  const activeFilterCount = [filters.search, filters.type, filters.status].filter(Boolean).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Obligations"
        title="Debts"
        description="Money borrowed, lent and repaid — with per-person balances and offline backups."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ExportMenu
              disabled={exporting !== null}
              exporting={exporting}
              onExportJson={handleExportJson}
              onExportPdf={handleExportPdf}
            />
            <Button onClick={openCreate}>
              <Plus aria-hidden="true" className="h-4 w-4" />
              Add debt
            </Button>
          </div>
        }
      />

      {Object.keys(personSummary).length > 0 && (
        <section className="card overflow-hidden" aria-label="Balance summary">
          <div className="flex flex-col gap-3 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-base font-semibold text-ink">Summary by person</h2>
              <p className="mt-0.5 text-xs text-muted">
                {summaryLoading ? 'Calculating…' : `${Object.keys(personSummary).length} ${Object.keys(personSummary).length === 1 ? 'person' : 'people'} tracked`}
              </p>
            </div>
            <Select
              label="Show"
              value={summaryFilter}
              onChange={(event) => setSummaryFilter(event.target.value)}
              containerClassName="sm:w-40"
            >
              <option value="all">Everyone</option>
              <option value="owing">You owe</option>
              <option value="owed">They owe you</option>
              <option value="settled">Settled</option>
            </Select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-line bg-elevated/40 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                  <th className="px-4 py-3 sm:px-6">Person</th>
                  <th className="px-4 py-3 text-right">Borrowed</th>
                  <th className="px-4 py-3 text-right">Returned</th>
                  <th className="px-4 py-3 text-right">Lent</th>
                  <th className="px-4 py-3 text-right">Received</th>
                  <th className="px-4 py-3 text-right sm:px-6">Net balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredSummaryEntries.map(([personName, data]) => (
                  <tr key={personName} className="transition-colors hover:bg-elevated/40">
                    <td className="px-4 py-3 sm:px-6">
                      <span className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary-strong">
                          {personName.charAt(0).toUpperCase()}
                        </span>
                        <span className="font-semibold text-ink">{personName}</span>
                      </span>
                    </td>
                    <td className="numeric px-4 py-3 text-right text-sm text-danger">
                      {formatCurrency(data.borrowed, currency)}
                    </td>
                    <td className="numeric px-4 py-3 text-right text-sm text-success">
                      {formatCurrency(data.borrowedReturned, currency)}
                    </td>
                    <td className="numeric px-4 py-3 text-right text-sm text-primary">
                      {formatCurrency(data.lent, currency)}
                    </td>
                    <td className="numeric px-4 py-3 text-right text-sm text-muted">
                      {formatCurrency(data.lentReceived, currency)}
                    </td>
                    <td
                      className={`numeric px-4 py-3 text-right text-sm font-semibold sm:px-6 ${
                        data.net >= 0 ? 'text-success' : 'text-danger'
                      }`}
                    >
                      {data.net >= 0 ? '+' : '−'}
                      {formatCurrency(Math.abs(data.net), currency)}
                    </td>
                  </tr>
                ))}
                {filteredSummaryEntries.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted sm:px-6">
                      No people match this summary filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card p-4 sm:p-5" aria-label="Debt filters">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap xl:flex-nowrap xl:items-end">
          <Input
            label="Search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search title, person or notes"
            containerClassName="sm:min-w-[240px] sm:flex-1"
            leading={<Search aria-hidden="true" className="ml-2 h-4 w-4 text-muted" />}
          />

          <Select
            label="Type"
            value={filters.type}
            onChange={(event) => updateFilter('type', event.target.value)}
            containerClassName="sm:w-36 xl:w-40"
          >
            <option value="">All types</option>
            {DEBT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </Select>

          <Select
            label="Status"
            value={filters.status}
            onChange={(event) => updateFilter('status', event.target.value)}
            containerClassName="sm:w-44 xl:w-48"
          >
            <option value="">All statuses</option>
            {DEBT_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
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

          {activeFilterCount > 0 && (
            <Button variant="ghost" onClick={clearFilters} className="xl:mb-0">
              Clear filters
            </Button>
          )}
        </div>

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
            {filters.type && (
              <FilterChip
                label={`Type: ${DEBT_TYPES.find((t) => t.value === filters.type)?.label}`}
                onRemove={() => updateFilter('type', '')}
              />
            )}
            {filters.status && (
              <FilterChip
                label={`Status: ${DEBT_STATUSES.find((s) => s.value === filters.status)?.label}`}
                onRemove={() => updateFilter('status', '')}
              />
            )}
            {activeFilterCount > 1 && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear all
              </Button>
            )}
          </div>
        )}
      </section>

      <section className="card overflow-hidden" aria-label="Debt list">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-ink">All debts</h2>
            <p className="mt-0.5 text-xs text-muted">
              {pagination.total} {pagination.total === 1 ? 'record' : 'records'}
              {Object.keys(personSummary).length > 0 &&
                ` · You’re owed ${formatCurrency(Math.max(totals.owedToYou, 0), currency)} · You owe ${formatCurrency(totals.youOwe, currency)}`}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted">
            {loading ? (
              <span className="inline-flex items-center gap-1.5">
                <RefreshCw aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                Updating…
              </span>
            ) : (
              debts.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => refreshAll(page)}>
                  <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                  Refresh
                </Button>
              )
            )}
          </div>
        </div>

        {error ? (
          <div className="p-4 sm:p-6">
            <Alert tone="error" title="Could not load debts">
              <p>{error}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => loadDebts(page)}>
                Try again
              </Button>
            </Alert>
          </div>
        ) : loading && debts.length === 0 ? (
          <ListSkeleton />
        ) : debts.length === 0 ? (
          <div className="p-4 sm:p-6">
            {hasFilters ? (
              <EmptyState
                icon={SearchX}
                title="No debts match these filters"
                description="Try a different search or clear the filters to see more."
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={CircleDollarSign}
                title="No debts tracked yet"
                description="Record money you borrowed, lent or repaid and keep per-person balances in one place."
                action={
                  <Button onClick={openCreate}>
                    <Plus aria-hidden="true" className="h-4 w-4" />
                    Add your first debt
                  </Button>
                }
              />
            )}
          </div>
        ) : (
          <>
            <div className="hidden lg:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line bg-elevated/40 text-left text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                    <th className="px-4 py-3 sm:px-6">Debt</th>
                    <th className="px-4 py-3">Person</th>
                    <th className="px-4 py-3">Kind</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Repaid</th>
                    <th className="px-4 py-3 text-right">Remaining</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right sm:px-6">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {debts.map((debt) => {
                    const remaining = debtRemaining(debt);
                    return (
                      <tr key={debt._id} className="group transition-colors hover:bg-elevated/40">
                        <td className="px-4 py-3.5 sm:px-6">
                          <button
                            type="button"
                            onClick={() => setDetailDebt(debt)}
                            className="block max-w-[220px] text-left"
                          >
                            <p className="truncate font-semibold text-ink transition-colors group-hover:text-primary">
                              {debt.title}
                            </p>
                            {debt.notes && (
                              <p className="mt-0.5 truncate text-xs text-muted">{debt.notes}</p>
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-muted">{debt.personName}</td>
                        <td className="px-4 py-3.5">
                          <Badge tone={kindBadgeTone(debt)}>
                            <span className="inline-flex items-center gap-1">
                              <KindIcon debt={debt} className="h-3 w-3" />
                              {DEBT_KIND_LABELS[debtKind(debt)]}
                            </span>
                          </Badge>
                        </td>
                        <td className="numeric px-4 py-3.5 text-right text-sm font-semibold text-ink">
                          {formatCurrency(debt.amount, currency)}
                        </td>
                        <td className="numeric px-4 py-3.5 text-right text-sm text-success">
                          {formatCurrency(debtRepaid(debt), currency)}
                        </td>
                        <td className="numeric px-4 py-3.5 text-right text-sm font-semibold text-danger">
                          {formatCurrency(remaining, currency)}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge tone={statusBadgeTone(debt.status)}>
                            {DEBT_STATUS_LABELS[debt.status]}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-muted">
                          {formatDate(debt.date)}
                          {debt.dueDate && debt.status !== 'returned' && (
                            <span className="block text-[11px] text-muted/80">
                              due {formatDate(debt.dueDate)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right sm:px-6">
                          <div className="flex justify-end gap-1">
                            {debt.status !== 'returned' && (
                              <Tooltip label="Record repayment">
                                <button
                                  type="button"
                                  onClick={() => setReturnTarget(debt)}
                                  aria-label={`Record repayment for ${debt.title}`}
                                  className="rounded-lg p-2 text-muted transition-colors hover:bg-success-soft hover:text-success"
                                >
                                  <CircleDollarSign aria-hidden="true" className="h-4 w-4" />
                                </button>
                              </Tooltip>
                            )}
                            <Tooltip label="View details">
                              <button
                                type="button"
                                onClick={() => setDetailDebt(debt)}
                                aria-label={`View ${debt.title}`}
                                className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
                              >
                                <Eye aria-hidden="true" className="h-4 w-4" />
                              </button>
                            </Tooltip>
                            <Tooltip label="Edit debt">
                              <button
                                type="button"
                                onClick={() => openEdit(debt)}
                                aria-label={`Edit ${debt.title}`}
                                className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
                              >
                                <Edit3 aria-hidden="true" className="h-4 w-4" />
                              </button>
                            </Tooltip>
                            <Tooltip label="Delete debt">
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(debt)}
                                aria-label={`Delete ${debt.title}`}
                                className="rounded-lg p-2 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                              >
                                <Trash2 aria-hidden="true" className="h-4 w-4" />
                              </button>
                            </Tooltip>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-line lg:hidden">
              {debts.map((debt) => {
                const remaining = debtRemaining(debt);
                return (
                  <article key={debt._id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={kindBadgeTone(debt)}>{DEBT_KIND_LABELS[debtKind(debt)]}</Badge>
                          <Badge tone={statusBadgeTone(debt.status)}>
                            {DEBT_STATUS_LABELS[debt.status]}
                          </Badge>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetailDebt(debt)}
                          className="mt-2 block text-left text-sm font-semibold text-ink"
                        >
                          {debt.title}
                        </button>
                        <p className="mt-0.5 text-xs text-muted">
                          {debt.personName} · {formatDate(debt.date)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="numeric text-sm font-semibold text-ink">
                          {formatCurrency(debt.amount, currency)}
                        </p>
                        <p className="numeric mt-0.5 text-xs font-medium text-danger">
                          {formatCurrency(remaining, currency)} left
                        </p>
                      </div>
                    </div>
                    {debt.notes && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                        {debt.notes}
                      </p>
                    )}
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-xs text-muted">
                        Repaid {formatCurrency(debtRepaid(debt), currency)}
                      </span>
                      <div className="flex gap-1">
                        {debt.status !== 'returned' && (
                          <button
                            type="button"
                            onClick={() => setReturnTarget(debt)}
                            aria-label={`Record repayment for ${debt.title}`}
                            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-success-soft hover:text-success"
                          >
                            <CircleDollarSign aria-hidden="true" className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailDebt(debt)}
                          aria-label={`View ${debt.title}`}
                          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-ink"
                        >
                          <Eye aria-hidden="true" className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(debt)}
                          aria-label={`Edit ${debt.title}`}
                          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-ink"
                        >
                          <Edit3 aria-hidden="true" className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(debt)}
                          aria-label={`Delete ${debt.title}`}
                          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 aria-hidden="true" className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        <Pagination
          page={pagination.page}
          pages={pagination.pages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={setPage}
          itemLabel="debts"
        />
      </section>

      {formOpen && (
        <DebtFormModal
          debt={editingDebt}
          existingDebts={allDebts.length ? allDebts : debts}
          currency={currency}
          onClose={closeForm}
          onSaved={handleSaved}
        />
      )}

      {returnTarget && (
        <ReturnModal
          debt={returnTarget}
          currency={currency}
          onClose={() => setReturnTarget(null)}
          onSaved={() => {
            setReturnTarget(null);
            refreshAll(page);
          }}
        />
      )}

      {detailDebt && (
        <DebtDetailModal
          debt={detailDebt}
          currency={currency}
          onClose={() => setDetailDebt(null)}
          onEdit={() => openEdit(detailDebt)}
          onRepay={() => {
            setDetailDebt(null);
            setReturnTarget(detailDebt);
          }}
          onDelete={() => {
            setDetailDebt(null);
            setDeleteTarget(detailDebt);
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this debt?"
          description={`“${deleteTarget.title}” with ${deleteTarget.personName} will be permanently removed from your records.`}
          confirmLabel="Delete debt"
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

export default Debts;
