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
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { AnimatedMoney, Badge, GlassCard, PageHeader, Skeleton } from '../components/ui';
import { formatCompactCurrency, formatCurrency, formatDate, timeAgo } from '../utils/format';

export default function DashboardPage() {
  const { currency, hideAmounts, user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/dashboard?month=${month}&year=${year}`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [month, year]);

  const shiftMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  };

  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const kpis = data?.kpis || {
    totalFamilyBalance: data?.totalFamilyBalance ?? 0,
    monthlyIncome: data?.monthlyIncome ?? 0,
    monthlyExpenses: data?.monthlyExpenses ?? 0,
    availableBalance: data?.availableBalance ?? 0,
    totalSavings: data?.totalSavings ?? 0,
    budgetLimit: data?.monthlyBudget ?? 0,
    budgetUtilization: data?.budgetUtilization ?? 0,
    healthScore: data?.financialHealthScore ?? 0,
    healthLabel: data?.financialHealthLabel || 'Fair',
    savingsRate: data?.savingsRate ?? 0,
    netWorth: data?.netWorth ?? 0,
  };
  const budgetList = data?.budgetProgress || data?.budgets || [];
  const categoryList = (data?.categoryBreakdown || []).map((c) => ({
    ...c,
    amount: c.amount ?? c.value ?? 0,
    percentage: c.percentage ?? c.percent ?? 0,
  }));
  const trendList = (data?.monthlyTrend || []).map((t) => ({
    ...t,
    label: t.label || t.month,
  }));
  const heatList = (data?.spendingHeatmap || []).map((h, i) => ({
    ...h,
    day: h.day ?? (h.date ? Number(h.date.slice(-2)) : i + 1),
  }));

  const heatMax = Math.max(1, ...heatList.map((h) => Number(h.amount || 0)));

  return (
    <div>
      <PageHeader
        title={`Good day, ${(user?.fullName || 'Family').split(' ')[0]} 👋`}
        subtitle="Here’s your real-time household financial snapshot."
        actions={
          <>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5 dark:border-white/10 dark:bg-[#0B142C]">
              <button onClick={() => shiftMonth(-1)} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-white/10"><ChevronLeft className="h-4 w-4" /></button>
              <span className="min-w-[120px] text-center text-xs font-semibold">{monthLabel}</span>
              <button onClick={() => shiftMonth(1)} className="rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-white/10"><ChevronRight className="h-4 w-4" /></button>
            </div>
            <Link to="/transactions" className="btn-primary text-xs sm:text-sm">
              <Plus className="h-4 w-4" /> Add Transaction
            </Link>
          </>
        }
      />

      {loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
          <Skeleton className="h-80 sm:col-span-2 xl:col-span-3" />
          <Skeleton className="h-80" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Primary KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Total Family Balance', val: kpis.totalFamilyBalance, icon: Wallet, tone: 'emerald', sub: `Net Worth: ${formatCompactCurrency(kpis.netWorth, currency)}` },
              { label: 'Monthly Income', val: kpis.monthlyIncome, icon: ArrowUpRight, tone: 'emerald', sub: `Savings rate: ${kpis.savingsRate || 0}%` },
              { label: 'Monthly Expenses', val: kpis.monthlyExpenses, icon: ArrowDownRight, tone: 'rose', sub: `Budget used: ${kpis.budgetUtilization || 0}%` },
              { label: 'Total Savings', val: kpis.totalSavings, icon: Target, tone: 'violet', sub: `Available: ${formatCompactCurrency(kpis.availableBalance, currency)}` },
            ].map((card) => {
              const Icon = card.icon;
              const iconBg = card.tone === 'rose'
                ? 'bg-rose-500/15 text-rose-400'
                : card.tone === 'violet'
                  ? 'bg-violet-500/15 text-violet-400'
                  : 'bg-emerald-500/15 text-emerald-400';
              return (
                <GlassCard key={card.label} hover className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{card.label}</span>
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    <AnimatedMoney value={card.val} currency={currency} hidden={hideAmounts} />
                  </div>
                  <div className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">{card.sub}</div>
                </GlassCard>
              );
            })}
          </div>

          {/* Health Score + Budget Utilization + Quick AI Banner */}
          <div className="grid gap-4 lg:grid-cols-3">
            <GlassCard className="p-5 flex items-center gap-4">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30">
                <span className="text-2xl font-extrabold text-emerald-400">{kpis.healthScore ?? 0}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  <span className="text-sm font-bold">Financial Health Score</span>
                </div>
                <div className="mt-1"><Badge tone="emerald">{kpis.healthLabel || 'Good'}</Badge></div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700" style={{ width: `${kpis.healthScore || 0}%` }} />
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                <span>Monthly Budget Utilization</span>
                <span className={kpis.budgetUtilization > 100 ? 'text-rose-500' : 'text-emerald-500'}>{kpis.budgetUtilization || 0}%</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-lg font-extrabold">{hideAmounts ? '••••' : formatCurrency(kpis.monthlyExpenses, currency)}</span>
                <span className="text-xs text-slate-400">of {hideAmounts ? '••••' : formatCurrency(kpis.budgetLimit, currency)}</span>
              </div>
              <div className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${kpis.budgetUtilization > 100 ? 'bg-rose-500' : kpis.budgetUtilization > 80 ? 'bg-amber-400' : 'bg-gradient-to-r from-emerald-500 to-teal-400'}`}
                  style={{ width: `${Math.min(100, kpis.budgetUtilization || 0)}%` }}
                />
              </div>
            </GlassCard>

            <GlassCard className="p-5 bg-gradient-to-br from-violet-600/15 via-transparent to-emerald-500/10 border-violet-500/25 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-violet-500 dark:text-violet-300">
                  <Sparkles className="h-3.5 w-3.5" /> FAMORA AI Copilot
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  Ask where you spent the most or forecast next month’s family savings.
                </p>
              </div>
              <Link to="/ai-assistant" className="btn-purple shrink-0 text-xs py-2">
                <Bot className="h-4 w-4" /> Ask AI
              </Link>
            </GlassCard>
          </div>

          {/* Charts Row */}
          <div className="grid gap-6 xl:grid-cols-3">
            <GlassCard className="p-5 xl:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold">Income vs Expenses Trend</h3>
                  <p className="text-xs text-slate-500">6-month household cashflow</p>
                </div>
                <TrendingUp className="h-5 w-5 text-emerald-500" />
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendList}>
                    <defs>
                      <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                    <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => formatCompactCurrency(v, currency)} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={62} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0B142C', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff', fontSize: 12 }}
                      formatter={(val) => formatCurrency(val, currency)}
                    />
                    <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2.5} fill="url(#incGrad)" />
                    <Area type="monotone" dataKey="expense" name="Expenses" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#expGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            {/* Category Donut */}
            <GlassCard className="p-5 flex flex-col">
              <h3 className="text-base font-bold">Spending by Category</h3>
              <p className="text-xs text-slate-500 mb-3">Distribution for {monthLabel}</p>
              {categoryList.length ? (
                <>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryList.slice(0, 7)}
                          dataKey="amount"
                          nameKey="name"
                          innerRadius={52}
                          outerRadius={78}
                          paddingAngle={3}
                        >
                          {categoryList.slice(0, 7).map((entry, idx) => (
                            <Cell key={idx} fill={entry.color || '#10b981'} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0B142C', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff', fontSize: 12 }}
                          formatter={(val) => formatCurrency(val, currency)}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 space-y-1.5 max-h-32 overflow-y-auto pr-1">
                    {categoryList.slice(0, 6).map((c) => (
                      <div key={c.name} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 truncate">
                          <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                          <span className="truncate text-slate-600 dark:text-slate-300">{c.name}</span>
                        </span>
                        <span className="font-semibold shrink-0 ml-2">{c.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-400">No expenses logged this month</div>
              )}
            </GlassCard>
          </div>

          {/* Budgets + Recent Transactions + Upcoming Bills */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Budget Progress */}
            <GlassCard className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold">Budget Progress</h3>
                <Link to="/budgets" className="text-xs font-semibold text-emerald-500 hover:underline">View all</Link>
              </div>
              <div className="space-y-4">
                {budgetList.slice(0, 5).map((b) => {
                  const util = b.utilization ?? b.utilizationPercent ?? 0;
                  return (
                  <div key={b.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold truncate pr-2">{b.name}</span>
                      <span className={b.status === 'EXCEEDED' ? 'text-rose-500 font-bold' : b.status === 'WARNING' ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                        {util}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.min(100, util)}%`,
                          backgroundColor: b.status === 'EXCEEDED' ? '#ef4444' : b.status === 'WARNING' ? '#f59e0b' : (b.color || b.categoryColor || '#10b981'),
                        }}
                      />
                    </div>
                  </div>
                  );
                })}
                {!budgetList.length && <p className="text-xs text-slate-400">No budgets set yet.</p>}
              </div>
            </GlassCard>

            {/* Recent Transactions */}
            <GlassCard className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold">Recent Transactions</h3>
                <Link to="/transactions" className="text-xs font-semibold text-emerald-500 hover:underline">See all</Link>
              </div>
              <div className="space-y-2.5">
                {(data?.recentTransactions || []).map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{t.title}</div>
                      <div className="text-[11px] text-slate-500">{t.categoryName} · {t.familyMemberName || t.memberName || 'Family'}</div>
                    </div>
                    <div className={`text-sm font-bold shrink-0 ${t.type === 'INCOME' ? 'text-emerald-500' : 'text-slate-800 dark:text-slate-200'}`}>
                      {hideAmounts ? '••••' : `${t.type === 'INCOME' ? '+' : '-'}${formatCurrency(t.amount, currency)}`}
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Upcoming Bills & Activity */}
            <GlassCard className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-amber-400" /> Upcoming Bills</h3>
                <Link to="/bills" className="text-xs font-semibold text-emerald-500 hover:underline">Manage</Link>
              </div>
              <div className="space-y-2.5">
                {(data?.upcomingBills || []).map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-xl border border-slate-200/70 dark:border-white/[0.06] px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{b.name}</div>
                      <div className="text-[11px] text-slate-500">Due {formatDate(b.dueDate)}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold">{hideAmounts ? '••••' : formatCurrency(b.amount, currency)}</div>
                      <Badge tone={b.status === 'OVERDUE' ? 'rose' : 'amber'}>{b.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Savings Goals + Daily Spending Heatmap + Activity */}
          <div className="grid gap-6 lg:grid-cols-3">
            <GlassCard className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold">Savings Goals</h3>
                <Link to="/savings" className="text-xs font-semibold text-emerald-500 hover:underline">All goals</Link>
              </div>
              <div className="space-y-3.5">
                {(data?.savingsGoals || []).map((g) => {
                  const pct = g.progress ?? g.progressPercent ?? 0;
                  return (
                  <div key={g.id}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold">{g.name}</span>
                      <span className="text-emerald-500 font-bold">{pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, backgroundColor: g.color || '#10b981' }} />
                    </div>
                    <div className="mt-1 text-[10px] text-slate-500">
                      {hideAmounts ? '••••' : `${formatCurrency(g.currentAmount, currency)} / ${formatCurrency(g.targetAmount, currency)}`}
                    </div>
                  </div>
                  );
                })}
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <h3 className="text-base font-bold mb-1">Spending Heatmap</h3>
              <p className="text-xs text-slate-500 mb-4">Daily expense intensity this month</p>
              <div className="grid grid-cols-7 gap-1.5">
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
                      key={h.day}
                      title={`${h.date}: ${formatCurrency(h.amount, currency)}`}
                      className={`aspect-square rounded-md flex items-center justify-center text-[10px] font-medium ${bg} ${ratio >= 0.65 ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`}
                    >
                      {h.day}
                    </div>
                  );
                })}
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold flex items-center gap-1.5"><Activity className="h-4 w-4 text-violet-400" /> Family Activity</h3>
                <Link to="/family" className="text-xs font-semibold text-emerald-500 hover:underline">Family Hub</Link>
              </div>
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {(data?.activityFeed || []).map((a) => (
                  <div key={a.id} className="flex items-start gap-2.5 text-xs">
                    <div className="mt-1 h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-slate-700 dark:text-slate-200"><span className="font-semibold">{a.userName}</span> — {a.details}</p>
                      <span className="text-[10px] text-slate-400">{timeAgo(a.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
}
