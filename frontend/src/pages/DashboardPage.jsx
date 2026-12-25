import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bot,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  BalanceCard,
  Badge,
  BudgetProgressCard,
  ChartCard,
  EmptyState,
  FinancialHealthCard,
  GlassCard,
  PageHeader,
  SavingsGoalCard,
  SkeletonCard,
  StatCard,
  TransactionItem,
} from '../components/ui';
import { formatCompactCurrency, formatCurrency, formatDate, timeAgo } from '../utils/format';

export default function DashboardPage() {
  const { currency, hideAmounts, user, family } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api.get(`/dashboard?month=${month}&year=${year}`)
      .then(setData)
      .catch((e) => setError(e.message || 'Unable to load dashboard data.'))
      .finally(() => setLoading(false));
  }, [month, year]);

  const shiftMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  };

  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const kpis = {
    totalFamilyBalance: data?.totalFamilyBalance ?? 0,
    monthlyIncome: data?.monthlyIncome ?? 0,
    monthlyExpenses: data?.monthlyExpenses ?? 0,
    availableBalance: data?.availableBalance ?? 0,
    totalSavings: data?.totalSavings ?? 0,
    monthlyBudget: data?.monthlyBudget ?? 0,
    budgetUtilization: data?.budgetUtilization ?? 0,
    healthScore: data?.financialHealthScore ?? 0,
    healthLabel: data?.financialHealthLabel || 'Fair',
    savingsRate: data?.savingsRate ?? 0,
    netWorth: data?.netWorth ?? 0,
  };

  const budgetList = data?.budgets || [];
  const categoryList = (data?.categoryBreakdown || []).map((c) => ({
    ...c,
    amount: c.value ?? c.amount ?? 0,
    percentage: c.percent ?? c.percentage ?? 0,
  }));
  const trendList = (data?.monthlyTrend || []).map((t) => ({
    ...t,
    label: t.month || t.label,
  }));
  const heatList = (data?.spendingHeatmap || []).map((h, i) => ({
    ...h,
    day: h.day ?? (h.date ? Number(h.date.slice(-2)) : i + 1),
  }));
  const heatMax = Math.max(1, ...heatList.map((h) => Number(h.amount || 0)));

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${(user?.fullName || 'Family').split(' ')[0]}`}
        subtitle={`Real-time household overview for ${data?.familyName || family?.name || 'your family'}.`}
        actions={
          <>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm dark:border-white/[0.09] dark:bg-[#0A1329]">
              <button onClick={() => shiftMonth(-1)} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-white/[0.06]">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[116px] text-center text-xs font-bold">{monthLabel}</span>
              <button onClick={() => shiftMonth(1)} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-white/[0.06]">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <Link to="/transactions" className="btn-primary text-xs sm:text-sm">
              <Plus className="h-4 w-4" /> Add Transaction
            </Link>
          </>
        }
      />

      {error && (
        <div className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-5">
          <div className="h-44 animate-pulse rounded-3xl bg-slate-200/80 dark:bg-white/[0.05]" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
          <div className="grid gap-6 xl:grid-cols-3">
            <SkeletonCard className="h-80 xl:col-span-2" />
            <SkeletonCard className="h-80" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Hero Balance Card */}
          <BalanceCard
            familyName={data?.familyName || family?.name || 'My Family'}
            balance={kpis.totalFamilyBalance}
            netWorth={kpis.netWorth}
            availableBalance={kpis.availableBalance}
            savingsRate={kpis.savingsRate}
            currency={currency}
            hidden={hideAmounts}
            actions={
              <>
                <Link to="/transactions" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-400">
                  <Plus className="h-3.5 w-3.5" /> Record Expense
                </Link>
                <Link to="/ai-assistant" className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur transition hover:bg-white/15">
                  <Bot className="h-3.5 w-3.5 text-emerald-300" /> Ask AI Copilot
                </Link>
              </>
            }
          />

          {/* KPI Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Monthly Income"
              value={kpis.monthlyIncome}
              currency={currency}
              hidden={hideAmounts}
              icon={ArrowUpRight}
              tone="emerald"
              subtitle={`Savings rate: ${kpis.savingsRate}%`}
            />
            <StatCard
              label="Monthly Expenses"
              value={kpis.monthlyExpenses}
              currency={currency}
              hidden={hideAmounts}
              icon={ArrowDownRight}
              tone="rose"
              subtitle={`Budget used: ${kpis.budgetUtilization}%`}
            />
            <StatCard
              label="Total Savings"
              value={kpis.totalSavings}
              currency={currency}
              hidden={hideAmounts}
              icon={Target}
              tone="violet"
              subtitle={`Available: ${hideAmounts ? '••••' : formatCompactCurrency(kpis.availableBalance, currency)}`}
            />
            <StatCard
              label="Monthly Budget"
              value={kpis.monthlyBudget}
              currency={currency}
              hidden={hideAmounts}
              icon={Wallet}
              tone="blue"
              subtitle={`${kpis.budgetUtilization}% utilized`}
            />
          </div>

          {/* Health Score + AI Copilot Banner */}
          <div className="grid gap-4 lg:grid-cols-3">
            <FinancialHealthCard
              score={kpis.healthScore}
              label={kpis.healthLabel}
              budgetUtilization={kpis.budgetUtilization}
              savingsRate={kpis.savingsRate}
            />

            <GlassCard className="p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Monthly Obligations</span>
                <Badge tone="amber">Recurring</Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] p-3">
                  <div className="text-[11px] text-slate-500">Monthly EMIs</div>
                  <div className="mt-0.5 text-base font-extrabold tabular-nums">
                    {hideAmounts ? '••••' : formatCurrency(data?.monthlyEmi || 0, currency)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] p-3">
                  <div className="text-[11px] text-slate-500">Subscriptions</div>
                  <div className="mt-0.5 text-base font-extrabold tabular-nums">
                    {hideAmounts ? '••••' : formatCurrency(data?.monthlySubscriptions || 0, currency)}
                  </div>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-5 bg-gradient-to-br from-violet-600/15 via-transparent to-emerald-500/10 border-violet-500/25 flex items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-500 dark:text-violet-300">
                  <Sparkles className="h-3.5 w-3.5" /> FAMORA AI Insights
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Analyze real spending patterns, spot unusual charges, and forecast next month’s family savings.
                </p>
              </div>
              <Link to="/ai-assistant" className="btn-purple shrink-0 !text-xs !py-2">
                <Bot className="h-4 w-4" /> Open
              </Link>
            </GlassCard>
          </div>

          {/* Main Charts Row */}
          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard
              title="Income vs Expenses"
              subtitle="6-month household cashflow comparison"
              action={<TrendingUp className="h-5 w-5 text-emerald-500" />}
              className="xl:col-span-2"
            >
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendList}>
                    <defs>
                      <linearGradient id="famoraInc" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="famoraExp" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                    <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => formatCompactCurrency(v, currency)} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0A1329', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff', fontSize: 12 }}
                      formatter={(val) => formatCurrency(val, currency)}
                    />
                    <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2.5} fill="url(#famoraInc)" />
                    <Area type="monotone" dataKey="expense" name="Expenses" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#famoraExp)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Expense Breakdown" subtitle={`Top categories · ${monthLabel}`}>
              {categoryList.length ? (
                <>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categoryList.slice(0, 7)} dataKey="amount" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={3}>
                          {categoryList.slice(0, 7).map((entry, idx) => (
                            <Cell key={idx} fill={entry.color || '#10b981'} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0A1329', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff', fontSize: 12 }}
                          formatter={(val) => formatCurrency(val, currency)}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 space-y-2 max-h-32 overflow-y-auto pr-1">
                    {categoryList.slice(0, 6).map((c) => (
                      <div key={c.name} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 truncate">
                          <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                          <span className="truncate text-slate-600 dark:text-slate-300">{c.name}</span>
                        </span>
                        <span className="font-bold tabular-nums ml-2">{c.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex h-60 items-center justify-center text-xs text-slate-400">
                  No expenses logged for {monthLabel}.
                </div>
              )}
            </ChartCard>
          </div>

          {/* Recent Transactions + Upcoming Bills */}
          <div className="grid gap-6 xl:grid-cols-3">
            <ChartCard
              title="Recent Transactions"
              subtitle="Latest household ledger entries"
              action={<Link to="/transactions" className="text-xs font-semibold text-emerald-500 hover:underline">View all</Link>}
              className="xl:col-span-2"
            >
              {(data?.recentTransactions || []).length ? (
                <div className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {data.recentTransactions.map((tx) => (
                    <TransactionItem key={tx.id} tx={tx} currency={currency} hidden={hideAmounts} />
                  ))}
                </div>
              ) : (
                <EmptyState title="No transactions yet" description="Add your first income or expense to populate your dashboard." />
              )}
            </ChartCard>

            <ChartCard
              title="Upcoming Bills"
              subtitle="Utilities, rent & renewals"
              action={<Link to="/bills" className="text-xs font-semibold text-emerald-500 hover:underline">Manage</Link>}
            >
              {(data?.upcomingBills || []).length ? (
                <div className="space-y-2.5">
                  {data.upcomingBills.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-2.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{b.name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <CalendarClock className="h-3 w-3" /> Due {formatDate(b.dueDate)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold tabular-nums">{hideAmounts ? '••••' : formatCurrency(b.amount, currency)}</div>
                        <Badge tone={b.status === 'OVERDUE' ? 'rose' : 'amber'}>{b.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-10 text-center text-xs text-slate-400">No upcoming bills right now.</p>
              )}
            </ChartCard>
          </div>

          {/* Budget Progress + Savings Goals */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold">Budget Progress</h3>
                <Link to="/budgets" className="text-xs font-semibold text-emerald-500 hover:underline">All budgets</Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {budgetList.slice(0, 4).map((b) => (
                  <BudgetProgressCard key={b.id} budget={b} currency={currency} hidden={hideAmounts} />
                ))}
                {!budgetList.length && (
                  <GlassCard className="p-6 text-center text-xs text-slate-400 sm:col-span-2">No budgets configured for this month.</GlassCard>
                )}
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold">Savings Goals</h3>
                <Link to="/savings" className="text-xs font-semibold text-emerald-500 hover:underline">All goals</Link>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {(data?.savingsGoals || []).slice(0, 4).map((g) => (
                  <SavingsGoalCard key={g.id} goal={g} currency={currency} hidden={hideAmounts} />
                ))}
                {!(data?.savingsGoals || []).length && (
                  <GlassCard className="p-6 text-center text-xs text-slate-400 sm:col-span-2">No savings goals created yet.</GlassCard>
                )}
              </div>
            </div>
          </div>

          {/* Heatmap + Activity Feed */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Daily Spending Heatmap" subtitle="Expense intensity over the last 35 days">
              <div className="grid grid-cols-7 gap-2">
                {heatList.map((h) => {
                  const ratio = Number(h.amount || 0) / heatMax;
                  const bg = ratio === 0
                    ? 'bg-slate-200/60 dark:bg-white/[0.04]'
                    : ratio < 0.3
                      ? 'bg-emerald-500/25'
                      : ratio < 0.65
                        ? 'bg-emerald-500/55'
                        : 'bg-emerald-500';
                  return (
                    <div
                      key={h.date || h.day}
                      title={`${h.date}: ${formatCurrency(h.amount, currency)}`}
                      className={`aspect-square rounded-lg flex items-center justify-center text-[10px] font-semibold transition-transform hover:scale-105 ${bg} ${ratio >= 0.65 ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {h.day}
                    </div>
                  );
                })}
              </div>
            </ChartCard>

            <ChartCard
              title="Family Activity Feed"
              subtitle="Recent actions across your household"
              action={<Activity className="h-4 w-4 text-violet-400" />}
            >
              {(data?.activityFeed || []).length ? (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {data.activityFeed.map((a) => (
                    <div key={a.id} className="flex items-start gap-2.5 text-xs border-b border-slate-100 pb-2.5 last:border-0 dark:border-white/[0.04]">
                      <div className="mt-1.5 h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-slate-700 dark:text-slate-200">
                          <span className="font-semibold">{a.userName}</span> — {a.details}
                        </p>
                        <span className="text-[10px] text-slate-400">{timeAgo(a.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-10 text-center text-xs text-slate-400">No recent activity yet.</p>
              )}
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  );
}
