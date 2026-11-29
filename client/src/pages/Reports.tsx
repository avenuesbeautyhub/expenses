import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  Receipt,
  RefreshCw,
  SearchX,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsAPI } from '../services/api';
import { MonthlyTrend, ReportData } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Field';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Alert } from '../components/ui/Alert';
import { ProgressBar } from '../components/ui/ProgressBar';
import {
  formatCurrency,
  formatDate,
  formatPercent,
  getErrorMessage,
} from '../utils/format';

type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all-time';

const PERIOD_OPTIONS: Array<{ value: ReportPeriod; label: string }> = [
  { value: 'daily', label: 'Today' },
  { value: 'weekly', label: 'This week' },
  { value: 'monthly', label: 'This month' },
  { value: 'yearly', label: 'This year' },
  { value: 'all-time', label: 'All time' },
];

const METRIC_TONES = {
  primary: 'bg-primary-soft text-primary-strong',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  accent: 'bg-accent-soft text-accent',
} as const;

const SummaryCard: React.FC<{
  label: string;
  value: string;
  hint: string;
  icon: React.ElementType;
  tone: keyof typeof METRIC_TONES;
  valueClass?: string;
}> = ({ label, value, hint, icon: Icon, tone, valueClass }) => (
  <div className="card">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
        <p className={`numeric mt-2 text-2xl font-semibold tracking-tight ${valueClass ?? 'text-ink'}`}>
          {value}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>
      </div>
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${METRIC_TONES[tone]}`}>
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>
    </div>
  </div>
);

const Reports: React.FC = () => {
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const currency = user?.currency || 'USD';
  const isDark = resolvedTheme === 'dark';

  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [monthlyTrend, setMonthlyTrend] = useState<MonthlyTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<ReportPeriod>('monthly');
  const [customRange, setCustomRange] = useState({ startDate: '', endDate: '' });
  const [useCustomRange, setUseCustomRange] = useState(false);
  const requestRef = useRef(0);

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
  const incomeColor = isDark ? '#7FBE9F' : '#38745A';
  const expenseColor = isDark ? '#D97A7E' : '#923A3E';
  const savingsColor = isDark ? '#C08AA4' : '#6A354B';

  const customReady =
    customRange.startDate !== '' && customRange.endDate !== '';

  const loadReportData = useCallback(async () => {
    if (useCustomRange && !customReady) {
      setReportData(null);
      setLoading(false);
      return;
    }

    const requestId = ++requestRef.current;
    setLoading(true);
    setError('');

    try {
      const params = useCustomRange
        ? { startDate: customRange.startDate, endDate: customRange.endDate }
        : { type: selectedPeriod };
      const response = await analyticsAPI.getReports(params);
      if (requestId !== requestRef.current) return;
      setReportData(response.data);
    } catch (loadError) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(loadError, 'Unable to load the report. Please try again.'));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [useCustomRange, customReady, customRange, selectedPeriod]);

  const loadMonthlyTrend = useCallback(async () => {
    try {
      const response = await analyticsAPI.getMonthlyTrend();
      setMonthlyTrend(response.data);
    } catch {
      // The trend chart simply stays empty if this request fails.
    }
  }, []);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  useEffect(() => {
    loadMonthlyTrend();
  }, [loadMonthlyTrend]);

  const categoryEntries = useMemo(() => {
    if (!reportData) return [];
    const total = Object.values(reportData.categoryBreakdown).reduce(
      (sum, value) => sum + value,
      0
    );
    return Object.entries(reportData.categoryBreakdown)
      .map(([name, value]) => ({ name, value, share: total > 0 ? (value / total) * 100 : 0 }))
      .sort((a, b) => b.value - a.value);
  }, [reportData]);

  const trendHasData = monthlyTrend.some(
    (month) => month.income !== 0 || month.expense !== 0 || month.savings !== 0
  );
  const reportIsEmpty =
    !!reportData &&
    reportData.totalIncome === 0 &&
    reportData.totalExpense === 0 &&
    categoryEntries.length === 0;

  const savingsRate =
    reportData && reportData.totalIncome > 0
      ? (reportData.savings / reportData.totalIncome) * 100
      : null;

  const periodLabel = useCustomRange
    ? `${formatDate(customRange.startDate)} – ${formatDate(customRange.endDate)}`
    : PERIOD_OPTIONS.find((option) => option.value === selectedPeriod)?.label.toLowerCase();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analysis"
        title="Reports"
        description="Totals, category breakdowns and monthly trends computed from your real records."
      />

      <section className="card p-4 sm:p-5" aria-label="Report period">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <Select
            label="Period"
            value={useCustomRange ? 'custom' : selectedPeriod}
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'custom') {
                setUseCustomRange(true);
              } else {
                setUseCustomRange(false);
                setSelectedPeriod(value as ReportPeriod);
              }
            }}
            containerClassName="sm:w-44"
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
            <option value="custom">Custom range</option>
          </Select>

          {useCustomRange && (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Input
                label="From"
                type="date"
                value={customRange.startDate}
                onChange={(event) =>
                  setCustomRange((current) => ({ ...current, startDate: event.target.value }))
                }
                containerClassName="sm:w-44"
              />
              <Input
                label="To"
                type="date"
                value={customRange.endDate}
                onChange={(event) =>
                  setCustomRange((current) => ({ ...current, endDate: event.target.value }))
                }
                containerClassName="sm:w-44"
              />
              {customRange.startDate && customRange.endDate && (
                <Button
                  variant="ghost"
                  onClick={() => setCustomRange({ startDate: '', endDate: '' })}
                >
                  Clear
                </Button>
              )}
            </div>
          )}

          <p className="flex items-center gap-1.5 text-xs text-muted sm:ml-auto sm:pb-2.5">
            <CalendarRange aria-hidden="true" className="h-3.5 w-3.5" />
            Showing {periodLabel}
            {loading && (
              <RefreshCw aria-hidden="true" className="ml-1 h-3.5 w-3.5 animate-spin" />
            )}
          </p>
        </div>
      </section>

      {error ? (
        <Alert tone="error" title="Could not load the report">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={loadReportData}>
            Try again
          </Button>
        </Alert>
      ) : loading && !reportData ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="card">
              <div className="skeleton h-3 w-24" />
              <div className="skeleton mt-3 h-8 w-32" />
              <div className="skeleton mt-2 h-3 w-40" />
            </div>
          ))}
        </div>
      ) : reportData ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Report totals">
            <SummaryCard
              label="Total income"
              value={formatCurrency(reportData.totalIncome, currency)}
              hint={periodLabel ?? ''}
              icon={ArrowUpRight}
              tone="success"
              valueClass="text-success"
            />
            <SummaryCard
              label="Total expenses"
              value={formatCurrency(reportData.totalExpense, currency)}
              hint={periodLabel ?? ''}
              icon={ArrowDownRight}
              tone="danger"
              valueClass="text-danger"
            />
            <SummaryCard
              label="Net savings"
              value={`${reportData.savings >= 0 ? '+' : '−'}${formatCurrency(Math.abs(reportData.savings), currency)}`}
              hint={
                reportData.savings >= 0
                  ? 'You spent less than you earned'
                  : 'Spending exceeded income'
              }
              icon={Wallet}
              tone={reportData.savings >= 0 ? 'primary' : 'danger'}
              valueClass={reportData.savings >= 0 ? 'text-primary' : 'text-danger'}
            />
            <SummaryCard
              label="Savings rate"
              value={savingsRate === null ? '—' : formatPercent(savingsRate, 1)}
              hint={
                savingsRate === null
                  ? 'No income recorded in this period'
                  : 'Share of income kept'
              }
              icon={TrendingUp}
              tone="accent"
            />
          </section>

          {reportIsEmpty ? (
            <section className="card p-4 sm:p-6">
              <EmptyState
                icon={BarChart3}
                title="Nothing to report for this period"
                description="Once you record income and expenses in this range, totals and breakdowns will appear here."
                action={
                  <Button variant="secondary" onClick={() => setSelectedPeriod('all-time')}>
                    View all time
                  </Button>
                }
              />
            </section>
          ) : (
            <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
              <section className="card p-5" aria-label="Category breakdown">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-ink">Spending by category</h2>
                    <p className="mt-0.5 text-xs text-muted">
                      {categoryEntries.length} {categoryEntries.length === 1 ? 'category' : 'categories'}
                    </p>
                  </div>
                </div>

                {categoryEntries.length === 0 ? (
                  <div className="py-10">
                    <EmptyState
                      icon={Receipt}
                      title="No categorized spending"
                      description="Expenses recorded in this period will be grouped here by category."
                    />
                  </div>
                ) : (
                  <ul className="mt-5 space-y-4">
                    {categoryEntries.map((entry, index) => (
                      <li key={entry.name}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="flex min-w-0 items-center gap-2 font-medium text-ink">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{
                                backgroundColor: isDark
                                  ? ['#E08279', '#C08AA4', '#D97A7E', '#D9A45E', '#7FBE9F', '#B39BAA', '#E39A9D', '#C9A46A'][
                                      index % 8
                                    ]
                                  : ['#D26861', '#6A354B', '#923A3E', '#B07A36', '#38745A', '#7C5C74', '#A05252', '#8C6A3E'][
                                      index % 8
                                    ],
                              }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{entry.name}</span>
                          </span>
                          <span className="numeric shrink-0 font-semibold text-ink">
                            {formatCurrency(entry.value, currency)}
                            <span className="ml-2 text-xs font-normal text-muted">
                              {formatPercent(entry.share, 0)}
                            </span>
                          </span>
                        </div>
                        <ProgressBar
                          className="mt-1.5"
                          value={entry.value}
                          max={categoryEntries[0]?.value || 1}
                          tone="primary"
                          size="sm"
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <div className="space-y-5">
                {reportData.highestExpense && (
                  <section className="card p-5" aria-label="Highest expense">
                    <h2 className="text-base font-semibold text-ink">Highest expense</h2>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {reportData.highestExpense.title}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <Badge tone="accent">{reportData.highestExpense.category}</Badge>
                          <span className="text-xs text-muted">
                            {formatDate(reportData.highestExpense.date)}
                          </span>
                        </div>
                      </div>
                      <p className="numeric shrink-0 text-lg font-semibold text-danger">
                        {formatCurrency(reportData.highestExpense.amount, currency)}
                      </p>
                    </div>
                  </section>
                )}

                {reportData.lowestExpense && reportData.lowestExpense._id !== reportData.highestExpense?._id && (
                  <section className="card p-5" aria-label="Lowest expense">
                    <h2 className="text-base font-semibold text-ink">Lowest expense</h2>
                    <div className="mt-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {reportData.lowestExpense.title}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <Badge tone="neutral">{reportData.lowestExpense.category}</Badge>
                          <span className="text-xs text-muted">
                            {formatDate(reportData.lowestExpense.date)}
                          </span>
                        </div>
                      </div>
                      <p className="numeric shrink-0 text-lg font-semibold text-success">
                        {formatCurrency(reportData.lowestExpense.amount, currency)}
                      </p>
                    </div>
                  </section>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}

      <section className="card p-5" aria-label="Monthly trend">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-ink">Monthly trend</h2>
            <p className="mt-0.5 text-xs text-muted">
              Income, spending and savings for the current year
            </p>
          </div>
        </div>

        {!trendHasData ? (
          <div className="py-8">
            <EmptyState
              icon={SearchX}
              title="No trend data yet"
              description="Monthly income and expense totals for this year will chart here once records exist."
            />
          </div>
        ) : (
          <div className="mt-4 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="monthName"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value: number) =>
                    value >= 1000 ? `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k` : `${value}`
                  }
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value: number, name: string) => [
                    formatCurrency(value, currency),
                    name,
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke={incomeColor}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  name="Expenses"
                  stroke={expenseColor}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="savings"
                  name="Savings"
                  stroke={savingsColor}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-line pt-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full" style={{ backgroundColor: incomeColor }} />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-full" style={{ backgroundColor: expenseColor }} />
            Expenses
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-0 w-4 border-t-2 border-dashed"
              style={{ borderColor: savingsColor }}
            />
            Savings
          </span>
        </div>
      </section>
    </div>
  );
};

export default Reports;
