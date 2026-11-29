import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Lightbulb,
  PiggyBank,
  PieChart as PieChartIcon,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { insightsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { Alert } from '../components/ui/Alert';
import { ProgressBar } from '../components/ui/ProgressBar';
import {
  formatCurrency,
  formatPercent,
  getErrorMessage,
} from '../utils/format';

type InsightsPeriod = 'month' | 'year' | 'all';

interface InsightsWarning {
  message: string;
  severity?: 'high' | 'medium' | 'low';
}

interface InsightsMessage {
  message: string;
}

interface InsightsData {
  summary: {
    totalExpense: number;
    totalIncome: number;
    savingsRate: number;
    budgetCount: number;
  };
  insights: InsightsMessage[];
  warnings: InsightsWarning[];
  recommendations: InsightsMessage[];
  categoryBreakdown: Record<string, number>;
  topCategories: Array<[string, number]>;
}

const PERIOD_OPTIONS = [
  { value: 'month', label: 'This month' },
  { value: 'year', label: 'This year' },
  { value: 'all', label: 'All time' },
] as const;

const METRIC_TONES = {
  primary: 'bg-primary-soft text-primary-strong',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  accent: 'bg-accent-soft text-accent',
} as const;

const SummaryCard: React.FC<{
  label: string;
  value: string;
  icon: React.ElementType;
  tone: keyof typeof METRIC_TONES;
}> = ({ label, value, icon: Icon, tone }) => (
  <div className="card">
    <div className="flex items-center gap-3">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${METRIC_TONES[tone]}`}>
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{label}</p>
        <p className="numeric mt-1 text-xl font-semibold tracking-tight text-ink">{value}</p>
      </div>
    </div>
  </div>
);

const Insights: React.FC = () => {
  const { user } = useAuth();
  const { resolvedTheme } = useTheme();
  const currency = user?.currency || 'USD';

  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState<InsightsPeriod>('month');
  const requestRef = useRef(0);

  const isDark = resolvedTheme === 'dark';
  const chartColors = isDark
    ? ['#E08279', '#C08AA4', '#D97A7E', '#D9A45E', '#7FBE9F', '#B39BAA']
    : ['#D26861', '#6A354B', '#923A3E', '#B07A36', '#38745A', '#7C5C74'];

  const loadInsights = useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    setError('');

    try {
      const response = await insightsAPI.getInsights({ period });
      if (requestId !== requestRef.current) return;
      setData(response.data);
    } catch (loadError) {
      if (requestId !== requestRef.current) return;
      setError(getErrorMessage(loadError, 'Unable to load insights. Please try again.'));
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  const hasContent = useMemo(() => {
    if (!data) return false;
    return (
      data.summary.totalExpense > 0 ||
      data.summary.totalIncome > 0 ||
      (data.warnings?.length ?? 0) > 0 ||
      (data.insights?.length ?? 0) > 0 ||
      (data.recommendations?.length ?? 0) > 0 ||
      (data.topCategories?.length ?? 0) > 0
    );
  }, [data]);

  const categoryTotal = useMemo(
    () =>
      data?.topCategories?.reduce((sum, [, amount]) => sum + amount, 0) ??
      data?.summary.totalExpense ??
      0,
    [data]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analysis"
        title="Insights"
        description="Automated observations about your spending, generated from your records."
        actions={
          <SegmentedControl
            ariaLabel="Insights period"
            options={PERIOD_OPTIONS}
            value={period}
            onChange={setPeriod}
            size="sm"
          />
        }
      />

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="card">
              <div className="skeleton h-11 w-11 rounded-xl" />
              <div className="skeleton mt-3 h-3 w-24" />
              <div className="skeleton mt-2 h-6 w-28" />
            </div>
          ))}
        </div>
      ) : error ? (
        <Alert tone="error" title="Could not load insights">
          <p>{error}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={loadInsights}>
            Try again
          </Button>
        </Alert>
      ) : data ? (
        <>
          {loading && (
            <p className="flex items-center justify-center gap-2 text-xs text-muted">
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              Updating insights…
            </p>
          )}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Insight summary">
            <SummaryCard
              label="Total expenses"
              value={formatCurrency(data.summary.totalExpense, currency)}
              icon={Wallet}
              tone="danger"
            />
            <SummaryCard
              label="Total income"
              value={formatCurrency(data.summary.totalIncome, currency)}
              icon={TrendingUp}
              tone="success"
            />
            <SummaryCard
              label="Savings rate"
              value={formatPercent(data.summary.savingsRate, 1)}
              icon={PiggyBank}
              tone="primary"
            />
            <SummaryCard
              label="Active budgets"
              value={String(data.summary.budgetCount)}
              icon={Target}
              tone="accent"
            />
          </section>

          {!hasContent ? (
            <section className="card p-4 sm:p-6">
              <EmptyState
                icon={Sparkles}
                title="No insights for this period yet"
                description="As you record expenses, income and budgets, observations and recommendations will appear here."
              />
            </section>
          ) : (
            <>
              {data.warnings && data.warnings.length > 0 && (
                <section aria-label="Warnings">
                  <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink">
                    <AlertTriangle aria-hidden="true" className="h-4 w-4 text-warning" />
                    Warnings
                  </h2>
                  <div className="space-y-2">
                    {data.warnings.map((warning, index) => (
                      <Alert
                        key={index}
                        tone={warning.severity === 'high' ? 'error' : 'warning'}
                      >
                        {warning.message}
                      </Alert>
                    ))}
                  </div>
                </section>
              )}

              {data.insights && data.insights.length > 0 && (
                <section aria-label="Insights">
                  <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink">
                    <Lightbulb aria-hidden="true" className="h-4 w-4 text-primary" />
                    Insights
                  </h2>
                  <div className="space-y-2">
                    {data.insights.map((insight, index) => (
                      <Alert key={index} tone="info">
                        {insight.message}
                      </Alert>
                    ))}
                  </div>
                </section>
              )}

              {data.recommendations && data.recommendations.length > 0 && (
                <section aria-label="Recommendations">
                  <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-ink">
                    <CalendarCheck aria-hidden="true" className="h-4 w-4 text-success" />
                    Recommendations
                  </h2>
                  <div className="space-y-2">
                    {data.recommendations.map((recommendation, index) => (
                      <Alert key={index} tone="success">
                        {recommendation.message}
                      </Alert>
                    ))}
                  </div>
                </section>
              )}

              {data.topCategories && data.topCategories.length > 0 && (
                <section className="card p-5" aria-label="Top spending categories">
                  <h2 className="text-base font-semibold text-ink">Top spending categories</h2>
                  <ul className="mt-5 space-y-4">
                    {data.topCategories.map(([category, amount], index) => {
                      const share =
                        categoryTotal > 0 ? (amount / categoryTotal) * 100 : 0;
                      const maxAmount = data.topCategories[0]?.[1] || 1;
                      return (
                        <li key={category}>
                          <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="flex min-w-0 items-center gap-2 font-medium text-ink">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: chartColors[index % chartColors.length] }}
                                aria-hidden="true"
                              />
                              <span className="truncate">{category}</span>
                            </span>
                            <span className="numeric shrink-0 font-semibold text-ink">
                              {formatCurrency(amount, currency)}
                              <span className="ml-2 text-xs font-normal text-muted">
                                {formatPercent(share, 0)}
                              </span>
                            </span>
                          </div>
                          <ProgressBar
                            className="mt-1.5"
                            value={amount}
                            max={maxAmount}
                            tone="primary"
                            size="sm"
                          />
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {data.categoryBreakdown && Object.keys(data.categoryBreakdown).length > 0 && (
                <section className="card p-5" aria-label="Category breakdown">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-base font-semibold text-ink">Category breakdown</h2>
                    <Badge tone="neutral">
                      {Object.keys(data.categoryBreakdown).length} categories
                    </Badge>
                  </div>
                  <ul className="mt-4 divide-y divide-line">
                    {Object.entries(data.categoryBreakdown)
                      .sort(([, a], [, b]) => Number(b) - Number(a))
                      .map(([category, amount]) => (
                        <li
                          key={category}
                          className="flex items-center justify-between gap-3 py-2.5"
                        >
                          <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
                            <PieChartIcon aria-hidden="true" className="h-3.5 w-3.5 text-muted" />
                            {category}
                          </span>
                          <span className="numeric text-sm font-semibold text-ink">
                            {formatCurrency(Number(amount), currency)}
                          </span>
                        </li>
                      ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </>
      ) : null}
    </div>
  );
};

export default Insights;
