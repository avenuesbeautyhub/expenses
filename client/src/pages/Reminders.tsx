import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Plus,
  RefreshCw,
  Repeat,
  Trash2,
} from 'lucide-react';
import { reminderAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Field';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Alert } from '../components/ui/Alert';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Tooltip } from '../components/ui/Tooltip';
import Modal from '../components/Modal';
import {
  formatCurrency,
  formatDate,
  getErrorMessage,
  toDateInputValue,
} from '../utils/format';

const REMINDER_CATEGORIES = [
  'Rent',
  'EMI',
  'Utilities',
  'Insurance',
  'Subscription',
  'Credit Card',
  'Loan',
  'Others',
];

const RECURRING_PERIODS = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
  { value: 'weekly', label: 'Weekly' },
] as const;

interface Reminder {
  _id: string;
  title: string;
  amount: number;
  dueDate: string;
  category: string;
  isRecurring: boolean;
  recurringPeriod?: string;
  isPaid: boolean;
  notes?: string;
}

type StatusFilter = 'all' | 'unpaid' | 'paid';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'paid', label: 'Paid' },
] as const;

const daysUntil = (dueDate: string): number =>
  Math.ceil((new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

const dueLabel = (reminder: Reminder): { text: string; tone: 'danger' | 'warning' | 'success' | 'neutral' } => {
  if (reminder.isPaid) return { text: 'Paid', tone: 'success' };
  const days = daysUntil(reminder.dueDate);
  if (days < 0) return { text: `Overdue by ${Math.abs(days)}d`, tone: 'danger' };
  if (days === 0) return { text: 'Due today', tone: 'warning' };
  if (days <= 3) return { text: `Due in ${days}d`, tone: 'warning' };
  return { text: `Due in ${days}d`, tone: 'neutral' };
};

const ListSkeleton: React.FC = () => (
  <div className="space-y-3" aria-hidden="true">
    {[0, 1, 2, 3].map((item) => (
      <div key={item} className="card flex items-center gap-4 p-4">
        <div className="skeleton h-10 w-10 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="skeleton h-3.5 w-1/3" />
          <div className="skeleton h-3 w-1/4" />
        </div>
        <div className="skeleton h-4 w-20" />
      </div>
    ))}
  </div>
);

const ReminderFormModal: React.FC<{
  reminder: Reminder | null;
  currency: string;
  onClose: () => void;
  onSaved: (mode: 'create' | 'update') => void;
}> = ({ reminder, currency, onClose, onSaved }) => {
  const toast = useToast();
  const defaultDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const [form, setForm] = useState({
    title: reminder?.title ?? '',
    amount: reminder ? String(reminder.amount) : '',
    dueDate: reminder ? toDateInputValue(reminder.dueDate) : toDateInputValue(defaultDue),
    category: reminder?.category ?? REMINDER_CATEGORIES[0],
    isRecurring: reminder?.isRecurring ?? false,
    recurringPeriod: reminder?.recurringPeriod ?? 'monthly',
    notes: reminder?.notes ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (key: keyof typeof form, value: string | boolean) => {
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

    if (!form.title.trim()) next.title = 'Enter a title for this reminder.';
    if (!form.amount.trim() || !Number.isFinite(amount) || amount <= 0) {
      next.amount = 'Enter an amount greater than zero.';
    }
    if (!form.dueDate) next.dueDate = 'Choose a due date.';
    if (!form.category) next.category = 'Choose a category.';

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
        dueDate: form.dueDate,
        category: form.category,
        isRecurring: form.isRecurring,
        recurringPeriod: form.isRecurring ? form.recurringPeriod : undefined,
        notes: form.notes.trim() || undefined,
      };

      if (reminder) {
        await reminderAPI.updateReminder(reminder._id, payload);
        toast.success('Reminder updated', `${payload.title} was saved.`);
      } else {
        await reminderAPI.createReminder(payload);
        toast.success('Reminder added', `${payload.title} was scheduled.`);
      }

      onSaved(reminder ? 'update' : 'create');
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to save this reminder. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title={reminder ? 'Edit reminder' : 'Add a reminder'}
      description={
        reminder
          ? 'Update the details below. Changes are saved to this account.'
          : 'Get reminded before a bill or payment is due.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="reminder-form" loading={saving}>
            {reminder ? 'Save changes' : 'Add reminder'}
          </Button>
        </>
      }
    >
      <form id="reminder-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <Input
          label="Title"
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          placeholder="e.g. Rent payment"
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
            label="Due date"
            type="date"
            value={form.dueDate}
            onChange={(event) => update('dueDate', event.target.value)}
            error={errors.dueDate}
            required
            disabled={saving}
          />
        </div>

        <Select
          label="Category"
          value={form.category}
          onChange={(event) => update('category', event.target.value)}
          error={errors.category}
          required
          disabled={saving}
        >
          {REMINDER_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>

        <div className="rounded-xl border border-line bg-elevated/50 p-4">
          <label className="flex cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={form.isRecurring}
              onChange={(event) => update('isRecurring', event.target.checked)}
              disabled={saving}
              className="h-4 w-4 rounded border-line-strong accent-[rgb(var(--primary))]"
            />
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Repeat aria-hidden="true" className="h-4 w-4 text-muted" />
              Recurring bill
            </span>
          </label>
          {form.isRecurring && (
            <div className="mt-3 sm:max-w-48">
              <Select
                label="Repeats"
                value={form.recurringPeriod}
                onChange={(event) => update('recurringPeriod', event.target.value)}
                disabled={saving}
              >
                {RECURRING_PERIODS.map((period) => (
                  <option key={period.value} value={period.value}>
                    {period.label}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <Textarea
          label="Notes"
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          placeholder="Optional details for this reminder."
          rows={3}
          disabled={saving}
        />
      </form>
    </Modal>
  );
};

const Reminders: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [upcomingReminders, setUpcomingReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Reminder | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [markingPaid, setMarkingPaid] = useState<string | null>(null);
  const requestRef = useRef(0);

  const loadReminders = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError('');

    try {
      const response = await reminderAPI.getReminders({
        status: filterStatus === 'all' ? undefined : filterStatus,
      });
      if (requestId !== requestRef.current) return;
      setReminders(response.data || []);
    } catch (loadError) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(loadError, 'Unable to load reminders. Please try again.'));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [filterStatus]);

  const loadUpcomingReminders = useCallback(async () => {
    try {
      const response = await reminderAPI.getUpcoming({ days: 7 });
      setUpcomingReminders(response.data || []);
    } catch {
      // Upcoming bills are supplementary; the main list still works.
    }
  }, []);

  useEffect(() => {
    loadReminders();
    loadUpcomingReminders();
  }, [loadReminders, loadUpcomingReminders]);

  const refresh = useCallback(() => {
    loadReminders();
    loadUpcomingReminders();
  }, [loadReminders, loadUpcomingReminders]);

  const openCreate = () => {
    setEditingReminder(null);
    setFormOpen(true);
  };

  const openEdit = (reminder: Reminder) => {
    setEditingReminder(reminder);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingReminder(null);
  };

  const handleSaved = () => {
    closeForm();
    refresh();
  };

  const handleMarkAsPaid = async (reminder: Reminder) => {
    setMarkingPaid(reminder._id);

    try {
      await reminderAPI.updateReminder(reminder._id, { isPaid: true });
      toast.success('Marked as paid', `“${reminder.title}” was marked paid.`);
      refresh();
    } catch (payError) {
      toast.error('Could not update', getErrorMessage(payError, 'Please try again.'));
    } finally {
      setMarkingPaid(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      await reminderAPI.deleteReminder(deleteTarget._id);
      toast.success('Reminder deleted', `“${deleteTarget.title}” was removed.`);
      setDeleteTarget(null);
      refresh();
    } catch (deleteError) {
      toast.error('Could not delete reminder', getErrorMessage(deleteError, 'Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  const upcoming = useMemo(
    () => upcomingReminders.filter((reminder) => !reminder.isPaid),
    [upcomingReminders]
  );

  const unpaidCount = useMemo(
    () => reminders.filter((reminder) => !reminder.isPaid).length,
    [reminders]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Obligations"
        title="Bill reminders"
        description="Upcoming payments and recurring bills, tracked in one place."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add reminder
          </Button>
        }
      />

      {upcoming.length > 0 && (
        <section className="card overflow-hidden" aria-label="Upcoming bills">
          <div className="flex items-center gap-2 border-b border-line bg-warning-soft/50 px-4 py-3.5 sm:px-6">
            <BellRing aria-hidden="true" className="h-4 w-4 text-warning" />
            <h2 className="text-sm font-semibold text-ink">Due in the next 7 days</h2>
            <Badge tone="warning">{upcoming.length}</Badge>
          </div>
          <ul className="divide-y divide-line">
            {upcoming.map((reminder) => {
              const days = daysUntil(reminder.dueDate);
              return (
                <li
                  key={reminder._id}
                  className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-warning-soft text-warning">
                      <Bell aria-hidden="true" className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{reminder.title}</p>
                      <p className="text-xs text-muted">
                        {reminder.category} · {formatCurrency(reminder.amount, currency)} ·{' '}
                        {days < 0
                          ? `overdue by ${Math.abs(days)}d`
                          : days === 0
                            ? 'due today'
                            : `${days}d left`}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={markingPaid === reminder._id}
                    onClick={() => handleMarkAsPaid(reminder)}
                    className="sm:shrink-0"
                  >
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                    Mark as paid
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Filter reminders by status"
          options={STATUS_OPTIONS}
          value={filterStatus}
          onChange={setFilterStatus}
          size="sm"
        />
        {loading && reminders.length > 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            Updating…
          </span>
        )}
      </div>

      {error ? (
        <Alert tone="error" title="Could not load reminders">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={loadReminders}>
            Try again
          </Button>
        </Alert>
      ) : loading && reminders.length === 0 ? (
        <ListSkeleton />
      ) : reminders.length === 0 ? (
        <section className="card p-4 sm:p-6">
          <EmptyState
            icon={filterStatus === 'all' ? Bell : AlarmClock}
            title={
              filterStatus === 'all'
                ? 'No reminders yet'
                : `No ${filterStatus} reminders`
            }
            description={
              filterStatus === 'all'
                ? 'Add a bill or payment and set its due date — it will show up here and in the upcoming list.'
                : 'Try a different status filter to see your other reminders.'
            }
            action={
              filterStatus === 'all' ? (
                <Button onClick={openCreate}>
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add your first reminder
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => setFilterStatus('all')}>
                  Show all reminders
                </Button>
              )
            }
          />
        </section>
      ) : (
        <section className="card divide-y divide-line overflow-hidden" aria-label="Reminders">
          {reminders.map((reminder) => {
            const due = dueLabel(reminder);
            return (
              <article
                key={reminder._id}
                className={`flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-elevated/40 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
                  reminder.isPaid ? 'opacity-70' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                      reminder.isPaid
                        ? 'bg-success-soft text-success'
                        : 'bg-elevated text-muted'
                    }`}
                  >
                    {reminder.isPaid ? (
                      <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
                    ) : (
                      <CalendarClock aria-hidden="true" className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`truncate text-sm font-semibold ${
                          reminder.isPaid ? 'text-muted line-through' : 'text-ink'
                        }`}
                      >
                        {reminder.title}
                      </p>
                      <Badge tone={due.tone}>{due.text}</Badge>
                      {reminder.isRecurring && (
                        <Badge tone="neutral">
                          <span className="inline-flex items-center gap-1">
                            <Repeat aria-hidden="true" className="h-3 w-3" />
                            {reminder.recurringPeriod ?? 'Recurring'}
                          </span>
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {reminder.category} · {formatCurrency(reminder.amount, currency)} ·{' '}
                      {formatDate(reminder.dueDate)}
                      {unpaidCount > 0 && filterStatus === 'all' && !reminder.isPaid && ' · unpaid'}
                    </p>
                    {reminder.notes && (
                      <p className="mt-1 line-clamp-1 text-xs text-muted/80">{reminder.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 pl-13 sm:pl-0">
                  {!reminder.isPaid && (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={markingPaid === reminder._id}
                      onClick={() => handleMarkAsPaid(reminder)}
                    >
                      <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                      Mark paid
                    </Button>
                  )}
                  <Tooltip label="Edit reminder">
                    <button
                      type="button"
                      onClick={() => openEdit(reminder)}
                      aria-label={`Edit ${reminder.title}`}
                      className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-ink"
                    >
                      <Edit3 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </Tooltip>
                  <Tooltip label="Delete reminder">
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(reminder)}
                      aria-label={`Delete ${reminder.title}`}
                      className="rounded-lg p-2 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </Tooltip>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {formOpen && (
        <ReminderFormModal
          reminder={editingReminder}
          currency={currency}
          onClose={closeForm}
          onSaved={handleSaved}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this reminder?"
          description={`“${deleteTarget.title}” will be permanently removed.`}
          confirmLabel="Delete reminder"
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

export default Reminders;
