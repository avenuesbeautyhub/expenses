import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Gauge,
  PieChart as PieChartIcon,
  PiggyBank,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsAPI, budgetAPI, debtAPI, savingsGoalAPI } from '../services/api';
import {
  Budget,
  DashboardData,
  Debt,
  MonthlyTrend,
  SavingsGoal,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ProgressBar, type ProgressTone } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Tooltip as InfoTooltip } from '../components/ui/Tooltip';
import {
  clamp,
  formatCurrency,
  formatDate,
  formatPercent,
  getErrorMessage,
  getGreeting,
} from '../utils/format';
import { cn } from '../utils/cn';

type Period = 'month' | 'year' | 'all';

const periodOptions = [
  { value: 'month', label: '30 days' },
  { value: 'year', label: 'This year' },
  { value: 'all', label: 'All time' },
] as const;

const PERIOD_LABELS: Record<Period, string> = {
  month: 'the last 30 days',
  year: 'this year so far',
  all: 'all recorded time',
};

const METRIC_TONES = {
  primary: 'bg-primary-soft text-primary-strong',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  accent: 'bg-accent-soft text-accent',
} as const;

const LIGHT_CHART_COLORS = [
  '#D26861',
  '#6A354B',
  '#923A3E',
  '#B07A36',
  '#38745A',
  '#7C5C74',
  '#A05252',
  '#8C6A3E',
];

const DARK_CHART_COLORS = [
  '#E08279',
  '#C08AA4',
  '#D97A7E',
  '#D9A45E',
  '#7FBE9F',
  '#B39BAA',
  '#E39A9D',
  '#C9A46A',
];

const getBudgetTone = (percentage: number, isExceeded: boolean): ProgressTone => {
  if (isExceeded) return 'danger';
  if (percentage >= 80) return 'warning';
  return 'success';
};

const summarizeDebts = (debts: Debt[]) => {
  let borrowed = 0;
  let borrowedReturned = 0;
  let lent = 0;
  let lentReceived = 0;

  debts.forEach((debt) => {
    if (debt.type === 'borrow') {
      // If status is returned, this is a repayment entry (legacy data)
      if (debt.status === 'returned') {
        borrowedReturned += debt.amount;
      } else {
        borrowed += debt.amount;
        if (debt.returnedAmount > 0) {
          borrowedReturned += debt.returnedAmount;
        }
      }
    } else if (debt.type === 'lend') {
      // If status is returned, this is a repayment entry (legacy data)
      if (debt.status === 'returned') {
        lentReceived += debt.amount;
      } else {
        lent += debt.amount;
        if (debt.returnedAmount > 0) {
          lentReceived += debt.returnedAmount;
        }
      }
    } else if (debt.type === 'return') {
      borrowedReturned += debt.amount;
    }
  });

  const owedToYou = lent - lentReceived;
  const youOwe = borrowed - borrowedReturned;

  return { borrowed: youOwe, lent: owedToYou, net: owedToYou - youOwe };
};

const MetricCard: React.FC<{
  label: string;
  value: string;
  hint: string;
  icon: React.ElementType;
  tone: keyof typeof METRIC_TONES;
}> = ({ label, value, hint, icon: Icon, tone }) => (
  <div className="card card-hover">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
        <p className="numeric mt-2 text-2xl font-semibold tracking-tight text-ink">{value}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>
      </div>
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', METRIC_TONES[tone])}>
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>
    </div>
  </div>
);

const SideCardSkeleton: React.FC = () => (
  <div className="mt-5 space-y-3" aria-hidden="true">
    <div className="skeleton h-8 w-32" />
    <div className="skeleton h-2.5 w-full" />
    <div className="skeleton h-2.5 w-4/5" />
    <div className="skeleton h-2.5 w-3/5" />
  </div>
);

const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6" aria-hidden="true">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[0, 1, 2, 3].map((item) => (
        <div key={item} className="card">
          <div className="skeleton h-3 w-24" />
          <div className="skeleton mt-3 h-8 w-32" />
          <div className="skeleton mt-2 h-3 w-40" />
        </div>
      ))}
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
      <div className="card">
        <div className="skeleton h-4 w-32" />
        <div className="skeleton mt-6 h-72 w-full" />
      </div>
      <div className="card">
        <div className="skeleton h-4 w-36" />
        <div className="mt-6 space-y-5">
          {[0, 1, 2, 3].map((item) => (
            <div key={item}>
              <div className="skeleton h-3 w-full" />
              <div className="skeleton mt-2 h-2 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const [data, setData] = useState<DashboardData | null>(null);
  const [trend, setTrend] = useState<MonthlyTrend[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [sideLoading, setSideLoading] = useState(true);
  const [error, setError] = useState('');
  const [sideError, setSideError] = useState(false);
  const [period, setPeriod] = useState<Period>('month');
  const requestRef = useRef(0);

  const currency = user?.currency || 'USD';
  const isDark = resolvedTheme === 'dark';
  const axisColor = isDark ? '#A99BA4' : '#6E5C66';
  const gridColor = isDark ? '#2A2032' : '#E7DDD9';
  const tooltipStyle: React.CSSProperties = {
    backgroundColor: isDark ? '#0C0918' : '#FFFFFF',
    border: `1px solid ${isDark ? '#2A2032' : '#E7DDD9'}`,
    borderRadius: '12px',
    boxShadow: '0 18px 40px -18px rgba(4, 5, 18, 0.25)',
    color: isDark ? '#F6EEF0' : '#1C111A',
    fontSize: '12px',
    padding: '8px 12px',
  };
  const chartColors = isDark ? DARK_CHART_COLORS : LIGHT_CHART_COLORS;
  const incomeColor = isDark ? '#7FBE9F' : '#38745A';
  const expenseColor = isDark ? '#D97A7E' : '#923A3E';

  const loadDashboard = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError('');
    setData(null);

    try {
      const response = await analyticsAPI.getDashboard({ period });
      if (requestId !== requestRef.current) return;
      setData(response.data);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(err, 'Unable to load your dashboard. Please try again.'));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [period]);

  const loadSideData = useCallback(async () => {
    setSideLoading(true);
    setSideError(false);

    const now = new Date();
    const results = await Promise.allSettled([
      debtAPI.getDebts({ limit: 100 }),
      savingsGoalAPI.getSavingsGoals({ limit: 100 }),
      budgetAPI.getBudgets({ month: now.getMonth() + 1, year: now.getFullYear() }),
      analyticsAPI.getMonthlyTrend(),
    ]);

    let failed = false;

    const [debtResult, goalResult, budgetResult, trendResult] = results;

    if (debtResult.status === 'fulfilled') {
      setDebts(debtResult.value.data.debts || debtResult.value.data);
    } else {
      failed = true;
    }

    if (goalResult.status === 'fulfilled') {
      setGoals(goalResult.value.data.goals || goalResult.value.data);
    } else {
      failed = true;
    }

    if (budgetResult.status === 'fulfilled') {
      setBudgets(budgetResult.value.data);
    } else {
      failed = true;
    }

    if (trendResult.status === 'fulfilled') {
      setTrend(trendResult.value.data);
    } else {
      failed = true;
    }

    setSideError(failed);
    setSideLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    loadSideData();
  }, [loadSideData]);

  const categoryEntries = useMemo(() => {
    if (!data) return [];
    return Object.entries(data.categoryBreakdown)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [data]);

  const categoryTotal = useMemo(
    () => categoryEntries.reduce((sum, entry) => sum + entry.value, 0),
    [categoryEntries]
  );

  const sortedBudgets = useMemo(
    () =>
      [...budgets].sort((a, b) => {
        const exceededDiff = Number(Boolean(b.isExceeded)) - Number(Boolean(a.isExceeded));
        if (exceededDiff !== 0) return exceededDiff;
        return (b.percentage || 0) - (a.percentage || 0);
      }),
    [budgets]
  );

  const exceededBudgets = budgets.filter((budget) => budget.isExceeded).length;

  const debtSummary = useMemo(() => summarizeDebts(debts), [debts]);

  const savingsSummary = useMemo(() => {
    const totalTarget = goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
    const totalSaved = goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
    const completed = goals.filter((goal) => goal.status === 'completed').length;
    const fundedPercent = totalTarget > 0 ? clamp((totalSaved / totalTarget) * 100, 0, 100) : 0;

    return { totalTarget, totalSaved, completed, fundedPercent };
  }, [goals]);

  const trendIsEmpty = trend.every((month) => month.income === 0 && month.expense === 0);
  const isEmpty =
    !!data &&
    data.totalIncome === 0 &&
    data.totalExpense === 0 &&
    data.recentTransactions.length === 0;
  const recentTransactions = data?.recentTransactions.slice(0, 6) || [];
  const monthLabel = new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  const firstName = user?.name?.trim().split(/\s+/)[0];
  const greeting = getGreeting();
  const savingsRate = data && data.totalIncome > 0 ? (data.savings / data.totalIncome) * 100 : null;

  const refreshAll = () => {
    loadDashboard();
    loadSideData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={new Intl.DateTimeFormat(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        }).format(new Date())}
        title={firstName ? `${greeting}, ${firstName}` : greeting}
        description={`Income, spending and the categories behind them — ${PERIOD_LABELS[period]}.`}
        actions={
          <>
            <SegmentedControl
              options={periodOptions}
              value={period}
              onChange={setPeriod}
              ariaLabel="Dashboard period"
              size="sm"
            />
            <InfoTooltip label="Refresh dashboard" side="left">
              <Button
                variant="outline"
                size="icon"
                onClick={refreshAll}
                aria-label="Refresh dashboard"
                disabled={loading}
              >
                <RefreshCw
                  aria-hidden="true"
                  className={cn('h-4 w-4', loading && 'animate-spin')}
                />
              </Button>
            </InfoTooltip>
          </>
        }
      />

      {error && (
        <Alert tone="error" title="Could not load your dashboard">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={loadDashboard}>
            Try again
          </Button>
        </Alert>
      )}

      {sideError && (
        <Alert tone="warning" title="Some summaries could not be loaded">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>Budgets, debts or savings goals may be out of date.</p>
            <Button variant="ghost" size="sm" onClick={loadSideData}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      {loading && !data ? (
        <DashboardSkeleton />
      ) : data ? (
        <>
          {isEmpty && (
            <div className="rounded-2xl border border-primary/25 bg-primary-soft/60 p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-primary shadow-sm">
                    <Sparkles aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Nothing recorded in this period yet
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Add an expense or income entry to bring the dashboard to life.
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link to="/expenses" className="btn btn-primary btn-sm">
                    <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                    Add expense
                  </Link>
                  <Link to="/income" className="btn btn-secondary btn-sm">
                    Add income
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Net balance"
              value={formatCurrency(data.totalBalance, currency)}
              hint="Income minus expenses"
              icon={Wallet}
              tone="primary"
            />
            <MetricCard
              label="Income"
              value={formatCurrency(data.totalIncome, currency)}
              hint="Money received"
              icon={TrendingUp}
              tone="success"
            />
            <MetricCard
              label="Expenses"
              value={formatCurrency(data.totalExpense, currency)}
              hint="Money spent"
              icon={TrendingDown}
              tone="danger"
            />
            <MetricCard
              label="Savings rate"
              value={savingsRate === null ? '—' : formatPercent(savingsRate, 0)}
              hint={savingsRate === null ? 'Add income to calculate' : 'Share of income kept'}
              icon={PiggyBank}
              tone="accent"
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <section className="card">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-ink">Cash flow</h2>
                  <p className="mt-1 text-xs text-muted">
                    Income and expenses by month, {new Date().getFullYear()}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: incomeColor }}
                    />
                    Income
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: expenseColor }}
                    />
                    Expenses
                  </span>
                </div>
              </div>

              {sideLoading ? (
                <div className="mt-6 h-72 skeleton" aria-hidden="true" />
              ) : trendIsEmpty ? (
                <EmptyState
                  compact
                  className="mt-6"
                  icon={BarChart3}
                  title="No cash flow this year yet"
                  description="Income and expense entries will appear here month by month."
                  action={
                    <Link to="/expenses" className="btn btn-primary btn-sm">
                      Add an expense
                    </Link>
                  }
                />
              ) : (
                <div className="mt-6 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={trend}
                      margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
                      barGap={4}
                      barCategoryGap="28%"
                    >
                      <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="monthName"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: axisColor, fontSize: 11 }}
                        dy={6}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: axisColor, fontSize: 11 }}
                        width={56}
                        tickFormatter={(value: number | string) =>
                          formatCurrency(Number(value), currency, {
                            notation: 'compact',
                            maximumFractionDigits: 1,
                          })
                        }
                      />
                      <Tooltip
                        cursor={{
                          fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(4,5,18,0.04)',
                        }}
                        contentStyle={tooltipStyle}
                        itemStyle={{ color: isDark ? '#F6EEF0' : '#1C111A' }}
                        labelStyle={{ color: axisColor, fontWeight: 600, marginBottom: 4 }}
                        formatter={(value: number | string, name: string) => [
                          formatCurrency(Number(value), currency),
                          name === 'income' ? 'Income' : 'Expenses',
                        ]}
                      />
                      <Bar
                        dataKey="income"
                        name="income"
                        fill={incomeColor}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={18}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="expense"
                        name="expense"
                        fill={expenseColor}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={18}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">This month&apos;s budgets</h2>
                  <p className="mt-1 text-xs text-muted">{monthLabel}</p>
                </div>
                <div className="flex items-center gap-2">
                  {exceededBudgets > 0 && <Badge tone="danger">{exceededBudgets} over</Badge>}
                  <Link
                    to="/budgets"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Manage
                    <ArrowRight aria-hidden="true" className="h-3 w-3" />
                  </Link>
                </div>
              </div>

              {sideLoading ? (
                <SideCardSkeleton />
              ) : sortedBudgets.length === 0 ? (
                <EmptyState
                  compact
                  className="mt-5"
                  icon={Gauge}
                  title="No budgets set for this month"
                  description="Set a category limit to see how much is left at a glance."
                  action={
                    <Link to="/budgets" className="btn btn-primary btn-sm">
                      Create a budget
                    </Link>
                  }
                />
              ) : (
                <div className="mt-5 space-y-5">
                  {sortedBudgets.slice(0, 4).map((budget) => {
                    const spent = budget.spent ?? 0;
                    const remaining = budget.amount - spent;
                    const percentage = budget.percentage ?? 0;
                    const tone = getBudgetTone(percentage, Boolean(budget.isExceeded));
                    const status = budget.isExceeded
                      ? `Over by ${formatCurrency(Math.abs(remaining), currency)}`
                      : remaining === 0
                        ? 'Fully used'
                        : `${formatCurrency(remaining, currency)} left`;

                    return (
                      <div key={budget._id}>
                        <div className="mb-2 flex items-end justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {budget.category}
                            </p>
                            <p className="numeric mt-0.5 text-xs text-muted">
                              {formatCurrency(spent, currency)} of{' '}
                              {formatCurrency(budget.amount, currency)}
                            </p>
                          </div>
                          <span
                            className={cn(
                              'shrink-0 text-xs font-semibold',
                              tone === 'danger' ? 'text-danger' : 'text-muted'
                            )}
                          >
                            {status}
                          </span>
                        </div>
                        <ProgressBar value={spent} max={budget.amount} tone={tone} size="sm" />
                      </div>
                    );
                  })}
                  {sortedBudgets.length > 4 && (
                    <Link
                      to="/budgets"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      View all {sortedBudgets.length} budgets
                      <ArrowRight aria-hidden="true" className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              )}
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">Spending by category</h2>
                  <p className="mt-1 text-xs text-muted">Where the money went in this period</p>
                </div>
                <Link
                  to="/reports"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Reports
                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                </Link>
              </div>

              {categoryEntries.length === 0 ? (
                <EmptyState
                  compact
                  className="mt-5"
                  icon={PieChartIcon}
                  title="No expenses in this period"
                  description="Category spending will appear here once you add an expense."
                  action={
                    <Link to="/expenses" className="btn btn-primary btn-sm">
                      Add an expense
                    </Link>
                  }
                />
              ) : (
                <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                  <div className="relative h-44 w-44 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryEntries}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={54}
                          outerRadius={78}
                          paddingAngle={2}
                          stroke="none"
                          isAnimationActive={false}
                        >
                          {categoryEntries.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={chartColors[index % chartColors.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={tooltipStyle}
                          itemStyle={{ color: isDark ? '#F6EEF0' : '#1C111A' }}
                          formatter={(value: number | string, name: string) => [
                            formatCurrency(Number(value), currency),
                            String(name),
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                        Spent
                      </p>
                      <p className="numeric mt-1 max-w-[7rem] truncate text-lg font-semibold text-ink">
                        {formatCurrency(categoryTotal, currency)}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1 space-y-3">
                    {categoryEntries.slice(0, 5).map((entry, index) => {
                      const percent = categoryTotal > 0 ? (entry.value / categoryTotal) * 100 : 0;
                      return (
                        <div key={entry.name} className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: chartColors[index % chartColors.length],
                            }}
                          />
                          <span className="min-w-0 flex-1 truncate text-sm text-ink">
                            {entry.name}
                          </span>
                          <span className="numeric shrink-0 text-sm font-semibold text-ink">
                            {formatCurrency(entry.value, currency)}
                          </span>
                          <span className="numeric w-10 shrink-0 text-right text-xs text-muted">
                            {formatPercent(percent, 0)}
                          </span>
                        </div>
                      );
                    })}
                    {categoryEntries.length > 5 && (
                      <p className="text-xs text-muted">
                        +{categoryEntries.length - 5} more categories in Reports
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>

            <section className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">Recent activity</h2>
                  <p className="mt-1 text-xs text-muted">Expenses and income, most recent first</p>
                </div>
                <Link
                  to="/expenses"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  View all
                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                </Link>
              </div>

              {recentTransactions.length === 0 ? (
                <EmptyState
                  compact
                  className="mt-5"
                  icon={Wallet}
                  title="No recent transactions"
                  description="Add an expense or income entry and it will appear here."
                  action={
                    <>
                      <Link to="/expenses" className="btn btn-primary btn-sm">
                        Add expense
                      </Link>
                      <Link to="/income" className="btn btn-secondary btn-sm">
                        Add income
                      </Link>
                    </>
                  }
                />
              ) : (
                <div className="mt-4 divide-y divide-line">
                  {recentTransactions.map((transaction) => {
                    const isIncome = transaction.type === 'income';
                    const meta = isIncome
                      ? transaction.source
                      : `${transaction.category} · ${transaction.paymentMethod}`;

                    return (
                      <div
                        key={transaction._id}
                        className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <span
                          className={cn(
                            'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
                            isIncome
                              ? 'bg-success-soft text-success'
                              : 'bg-danger-soft text-danger'
                          )}
                        >
                          {isIncome ? (
                            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                          ) : (
                            <ArrowLeftRight aria-hidden="true" className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">
                            {transaction.title}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {meta} · {formatDate(transaction.date, { month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                        <p
                          className={cn(
                            'numeric shrink-0 text-sm font-semibold',
                            isIncome ? 'text-success' : 'text-danger'
                          )}
                        >
                          {isIncome ? '+' : '−'}
                          {formatCurrency(transaction.amount, currency)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">Debt snapshot</h2>
                  <p className="mt-1 text-xs text-muted">What you owe and what is owed to you</p>
                </div>
                <Link
                  to="/debts"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Open debts
                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                </Link>
              </div>

              {sideLoading ? (
                <SideCardSkeleton />
              ) : debts.length === 0 ? (
                <EmptyState
                  compact
                  className="mt-5"
                  icon={ArrowLeftRight}
                  title="No debts recorded"
                  description="Track money you borrow or lend, including partial repayments."
                  action={
                    <Link to="/debts" className="btn btn-primary btn-sm">
                      Add a debt
                    </Link>
                  }
                />
              ) : (
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-line bg-elevated/60 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                      You owe
                    </p>
                    <p className="numeric mt-1.5 text-lg font-semibold text-danger">
                      {formatCurrency(debtSummary.borrowed, currency)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-elevated/60 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                      Owed to you
                    </p>
                    <p className="numeric mt-1.5 text-lg font-semibold text-success">
                      {formatCurrency(debtSummary.lent, currency)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-elevated/60 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                      Net debt
                    </p>
                    <p
                      className={cn(
                        'numeric mt-1.5 text-lg font-semibold',
                        debtSummary.net >= 0 ? 'text-success' : 'text-danger'
                      )}
                    >
                      {formatCurrency(debtSummary.net, currency)}
                    </p>
                  </div>
                </div>
              )}
            </section>

            <section className="card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">Savings goals</h2>
                  <p className="mt-1 text-xs text-muted">Progress toward what you are saving for</p>
                </div>
                <Link
                  to="/savings-goals"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Open goals
                  <ArrowRight aria-hidden="true" className="h-3 w-3" />
                </Link>
              </div>

              {sideLoading ? (
                <SideCardSkeleton />
              ) : goals.length === 0 ? (
                <EmptyState
                  compact
                  className="mt-5"
                  icon={Target}
                  title="No savings goals yet"
                  description="Set a target and track contributions toward it over time."
                  action={
                    <Link to="/savings-goals" className="btn btn-primary btn-sm">
                      Set a goal
                    </Link>
                  }
                />
              ) : (
                <div className="mt-5">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="numeric text-2xl font-semibold text-ink">
                        {formatCurrency(savingsSummary.totalSaved, currency)}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        of {formatCurrency(savingsSummary.totalTarget, currency)} across{' '}
                        {goals.length} {goals.length === 1 ? 'goal' : 'goals'}
                      </p>
                    </div>
                    <Badge tone={savingsSummary.completed > 0 ? 'success' : 'neutral'}>
                      {savingsSummary.completed} completed
                    </Badge>
                  </div>
                  <ProgressBar
                    className="mt-4"
                    value={savingsSummary.totalSaved}
                    max={savingsSummary.totalTarget || 1}
                    tone={savingsSummary.fundedPercent >= 100 ? 'success' : 'primary'}
                    showValue
                    valueLabel={formatPercent(savingsSummary.fundedPercent, 0)}
                  />
                  <p className="mt-2 text-xs text-muted">
                    {savingsSummary.completed === goals.length
                      ? 'Every goal is complete.'
                      : `${formatPercent(savingsSummary.fundedPercent, 0)} of the combined target funded.`}
                  </p>
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default Dashboard;
