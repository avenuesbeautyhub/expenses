import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Edit3,
  PauseCircle,
  PiggyBank,
  Play,
  Plus,
  RefreshCw,
  SearchX,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { savingsGoalAPI } from '../services/api';
import { SavingsGoal } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Field';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Alert } from '../components/ui/Alert';
import { ProgressBar, ProgressTone } from '../components/ui/ProgressBar';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Tooltip } from '../components/ui/Tooltip';
import Modal from '../components/Modal';
import {
  formatCurrency,
  formatDate,
  formatPercent,
  getErrorMessage,
  toDateInputValue,
} from '../utils/format';

type StatusFilter = 'all' | 'active' | 'completed' | 'paused';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
] as const;

const statusBadgeTone = (status: SavingsGoal['status']): 'primary' | 'success' | 'warning' => {
  if (status === 'completed') return 'success';
  if (status === 'paused') return 'warning';
  return 'primary';
};

const statusLabel = (status: SavingsGoal['status']): string =>
  status.charAt(0).toUpperCase() + status.slice(1);

const progressTone = (progress: number): ProgressTone => {
  if (progress >= 100) return 'success';
  if (progress >= 75) return 'primary';
  return 'accent';
};

const daysUntil = (targetDate: string): number => {
  const diff = new Date(targetDate).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const ListSkeleton: React.FC = () => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
    {[0, 1, 2].map((item) => (
      <div key={item} className="card space-y-4 p-5">
        <div className="skeleton h-4 w-1/2" />
        <div className="skeleton h-2.5 w-full rounded-full" />
        <div className="grid grid-cols-2 gap-2">
          <div className="skeleton h-8" />
          <div className="skeleton h-8" />
        </div>
      </div>
    ))}
  </div>
);

const GoalFormModal: React.FC<{
  goal: SavingsGoal | null;
  currency: string;
  onClose: () => void;
  onSaved: (mode: 'create' | 'update') => void;
}> = ({ goal, currency, onClose, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState({
    title: goal?.title ?? '',
    category: goal?.category ?? '',
    targetAmount: goal ? String(goal.targetAmount) : '',
    currentAmount: goal ? String(goal.currentAmount) : '0',
    targetDate: goal ? toDateInputValue(goal.targetDate) : '',
    status: (goal?.status ?? 'active') as SavingsGoal['status'],
    description: goal?.description ?? '',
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
    const target = Number(form.targetAmount);
    const current = Number(form.currentAmount);

    if (!form.title.trim()) next.title = 'Enter a title for this goal.';
    if (!form.category.trim()) next.category = 'Enter a category.';
    if (!form.targetAmount.trim() || !Number.isFinite(target) || target <= 0) {
      next.targetAmount = 'Enter a target amount greater than zero.';
    }
    if (form.currentAmount.trim() && (!Number.isFinite(current) || current < 0)) {
      next.currentAmount = 'Enter a valid amount.';
    }
    if (!form.targetDate) next.targetDate = 'Choose a target date.';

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
        category: form.category.trim(),
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount) || 0,
        targetDate: form.targetDate,
        status: form.status,
        description: form.description.trim() || undefined,
      };

      if (goal) {
        await savingsGoalAPI.updateSavingsGoal(goal._id, payload);
        toast.success('Goal updated', `${payload.title} was saved.`);
      } else {
        await savingsGoalAPI.createSavingsGoal(payload);
        toast.success('Goal created', `${payload.title} was added.`);
      }

      onSaved(goal ? 'update' : 'create');
    } catch (error) {
      setServerError(getErrorMessage(error, 'Unable to save this goal. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title={goal ? 'Edit savings goal' : 'Add a savings goal'}
      description={
        goal
          ? 'Adjust the target, deadline or status.'
          : 'Set something you are saving toward and track progress over time.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="goal-form" loading={saving}>
            {goal ? 'Save changes' : 'Create goal'}
          </Button>
        </>
      }
    >
      <form id="goal-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Title"
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder="e.g. Emergency fund"
            error={errors.title}
            autoFocus
            required
            disabled={saving}
          />
          <Input
            label="Category"
            value={form.category}
            onChange={(event) => update('category', event.target.value)}
            placeholder="e.g. Emergency, Vacation"
            error={errors.category}
            required
            disabled={saving}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Target amount"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            value={form.targetAmount}
            onChange={(event) => update('targetAmount', event.target.value)}
            placeholder="0.00"
            error={errors.targetAmount}
            required
            disabled={saving}
            trailing={
              <span className="pr-2 text-xs font-semibold uppercase tracking-wide text-muted">
                {currency}
              </span>
            }
          />
          <Input
            label="Saved so far"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={form.currentAmount}
            onChange={(event) => update('currentAmount', event.target.value)}
            placeholder="0.00"
            error={errors.currentAmount}
            disabled={saving}
          />
          <Input
            label="Target date"
            type="date"
            value={form.targetDate}
            onChange={(event) => update('targetDate', event.target.value)}
            error={errors.targetDate}
            required
            disabled={saving}
          />
        </div>

        <Select
          label="Status"
          value={form.status}
          onChange={(event) => update('status', event.target.value)}
          disabled={saving}
        >
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="completed">Completed</option>
        </Select>

        <Textarea
          label="Description"
          value={form.description}
          onChange={(event) => update('description', event.target.value)}
          placeholder="Optional notes about this goal."
          rows={3}
          disabled={saving}
        />
      </form>
    </Modal>
  );
};

const ContributeModal: React.FC<{
  goal: SavingsGoal;
  currency: string;
  onClose: () => void;
  onSaved: () => void;
}> = ({ goal, currency, onClose, onSaved }) => {
  const toast = useToast();
  const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);
  const [amount, setAmount] = useState('');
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

    setSaving(true);

    try {
      await savingsGoalAPI.addContribution(goal._id, { amount: parsed });
      toast.success('Contribution added', `${formatCurrency(parsed, currency)} toward “${goal.title}”.`);
      onSaved();
    } catch (submitError) {
      setServerError(getErrorMessage(submitError, 'Unable to add this contribution.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      title={`Add to ${goal.title}`}
      description={`${formatCurrency(goal.currentAmount, currency)} of ${formatCurrency(goal.targetAmount, currency)} saved so far.`}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="goal-contribute-form" loading={saving}>
            Add contribution
          </Button>
        </>
      }
    >
      <form id="goal-contribute-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {serverError && <Alert tone="error">{serverError}</Alert>}

        <dl className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Saved</dt>
            <dd className="numeric mt-1 text-sm font-semibold text-ink">
              {formatCurrency(goal.currentAmount, currency)}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Target</dt>
            <dd className="numeric mt-1 text-sm font-semibold text-ink">
              {formatCurrency(goal.targetAmount, currency)}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-elevated/50 p-3">
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Left</dt>
            <dd className="numeric mt-1 text-sm font-semibold text-danger">
              {formatCurrency(remaining, currency)}
            </dd>
          </div>
        </dl>

        <Input
          label="Contribution amount"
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

        {remaining > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={saving}
            onClick={() => setAmount(String(remaining))}
          >
            Set to remaining balance
          </Button>
        )}
      </form>
    </Modal>
  );
};

const SavingsGoals: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'USD';

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [contributingGoal, setContributingGoal] = useState<SavingsGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const requestRef = useRef(0);

  const loadGoals = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError('');

    try {
      const response = await savingsGoalAPI.getSavingsGoals({ limit: 100 });
      if (requestId !== requestRef.current) return;
      setGoals(response.data.goals || response.data || []);
    } catch (loadError) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(loadError, 'Unable to load savings goals. Please try again.'));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const filteredGoals = useMemo(
    () => (filterStatus === 'all' ? goals : goals.filter((goal) => goal.status === filterStatus)),
    [goals, filterStatus]
  );

  const summary = useMemo(() => {
    const totalTarget = goals.reduce((sum, g) => sum + g.targetAmount, 0);
    const totalSaved = goals.reduce((sum, g) => sum + g.currentAmount, 0);
    const completed = goals.filter((g) => g.status === 'completed').length;
    const active = goals.filter((g) => g.status === 'active').length;
    const fundedPercent = totalTarget > 0 ? Math.min((totalSaved / totalTarget) * 100, 100) : 0;
    return { totalTarget, totalSaved, completed, active, fundedPercent };
  }, [goals]);

  const openCreate = () => {
    setEditingGoal(null);
    setFormOpen(true);
  };

  const openEdit = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingGoal(null);
  };

  const handleSaved = () => {
    closeForm();
    loadGoals();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      await savingsGoalAPI.deleteSavingsGoal(deleteTarget._id);
      toast.success('Goal deleted', `“${deleteTarget.title}” was removed.`);
      setDeleteTarget(null);
      loadGoals();
    } catch (deleteError) {
      toast.error('Could not delete goal', getErrorMessage(deleteError, 'Please try again.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Planning"
        title="Savings goals"
        description="Targets you are working toward, with progress tracked against your contributions."
        actions={
          <Button onClick={openCreate}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add goal
          </Button>
        }
      />

      {goals.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Goals summary">
          <div className="card">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                <PiggyBank aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                  Total target
                </p>
                <p className="numeric mt-1 text-xl font-semibold tracking-tight text-ink">
                  {formatCurrency(summary.totalTarget, currency)}
                </p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
                <TrendingUp aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                  Total saved
                </p>
                <p className="numeric mt-1 text-xl font-semibold tracking-tight text-ink">
                  {formatCurrency(summary.totalSaved, currency)}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {formatPercent(summary.fundedPercent, 0)} funded overall
                </p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary-strong">
                <Wallet aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                  Active goals
                </p>
                <p className="numeric mt-1 text-xl font-semibold tracking-tight text-ink">
                  {summary.active}
                </p>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success-soft text-success">
                <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                  Completed
                </p>
                <p className="numeric mt-1 text-xl font-semibold tracking-tight text-ink">
                  {summary.completed}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          ariaLabel="Filter goals by status"
          options={STATUS_OPTIONS}
          value={filterStatus}
          onChange={setFilterStatus}
          size="sm"
        />
        {loading && goals.length > 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
            Updating…
          </span>
        )}
      </div>

      {error ? (
        <Alert tone="error" title="Could not load savings goals">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={loadGoals}>
            Try again
          </Button>
        </Alert>
      ) : loading && goals.length === 0 ? (
        <ListSkeleton />
      ) : filteredGoals.length === 0 ? (
        <section className="card p-4 sm:p-6">
          {goals.length === 0 ? (
            <EmptyState
              icon={PiggyBank}
              title="No savings goals yet"
              description="Create a goal for something you're saving toward — an emergency fund, a trip or a purchase."
              action={
                <Button onClick={openCreate}>
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add your first goal
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title={`No ${filterStatus} goals`}
              description="Try a different status filter to see your other goals."
              action={
                <Button variant="secondary" onClick={() => setFilterStatus('all')}>
                  Show all goals
                </Button>
              }
            />
          )}
        </section>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Savings goals">
          {filteredGoals.map((goal) => {
            const progress =
              goal.targetAmount > 0
                ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
                : 0;
            const days = daysUntil(goal.targetDate);
            const overdue = days < 0;
            const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);

            return (
              <article key={goal._id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Badge tone={statusBadgeTone(goal.status)}>
                      <span className="inline-flex items-center gap-1">
                        {goal.status === 'active' && <Play aria-hidden="true" className="h-3 w-3" />}
                        {goal.status === 'completed' && (
                          <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                        )}
                        {goal.status === 'paused' && (
                          <PauseCircle aria-hidden="true" className="h-3 w-3" />
                        )}
                        {statusLabel(goal.status)}
                      </span>
                    </Badge>
                    <h3 className="mt-2 truncate text-base font-semibold text-ink">{goal.title}</h3>
                    <p className="mt-0.5 text-xs text-muted">{goal.category}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Tooltip label="Edit goal">
                      <button
                        type="button"
                        onClick={() => openEdit(goal)}
                        aria-label={`Edit ${goal.title}`}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface hover:text-ink"
                      >
                        <Edit3 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </Tooltip>
                    <Tooltip label="Delete goal">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(goal)}
                        aria-label={`Delete ${goal.title}`}
                        className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </Tooltip>
                  </div>
                </div>

                {goal.description && (
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                    {goal.description}
                  </p>
                )}

                <div className="mt-4">
                  <ProgressBar
                    value={goal.currentAmount}
                    max={goal.targetAmount}
                    tone={progressTone(progress)}
                    label={`${formatPercent(progress, 1)} complete`}
                    valueLabel={`${formatCurrency(goal.currentAmount, currency)} / ${formatCurrency(goal.targetAmount, currency)}`}
                    showValue
                  />
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock aria-hidden="true" className="h-3.5 w-3.5" />
                    {overdue
                      ? `Overdue by ${Math.abs(days)} days`
                      : days === 0
                        ? 'Due today'
                        : `${days} days left`}
                  </span>
                  <span className="numeric">{formatCurrency(remaining, currency)} to go</span>
                </div>

                {goal.targetDate && (
                  <p className="mt-1 text-[11px] text-muted/80">Target {formatDate(goal.targetDate)}</p>
                )}

                <div className="mt-4 flex gap-2 border-t border-line pt-4">
                  {goal.status === 'active' && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      onClick={() => setContributingGoal(goal)}
                    >
                      <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                      Add money
                    </Button>
                  )}
                  <Button
                    variant={goal.status === 'active' ? 'outline' : 'secondary'}
                    size="sm"
                    className="flex-1"
                    onClick={() => openEdit(goal)}
                  >
                    <Edit3 aria-hidden="true" className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {formOpen && (
        <GoalFormModal
          goal={editingGoal}
          currency={currency}
          onClose={closeForm}
          onSaved={handleSaved}
        />
      )}

      {contributingGoal && (
        <ContributeModal
          goal={contributingGoal}
          currency={currency}
          onClose={() => setContributingGoal(null)}
          onSaved={() => {
            setContributingGoal(null);
            loadGoals();
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this goal?"
          description={`“${deleteTarget.title}” and its progress will be permanently removed.`}
          confirmLabel="Delete goal"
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

export default SavingsGoals;
