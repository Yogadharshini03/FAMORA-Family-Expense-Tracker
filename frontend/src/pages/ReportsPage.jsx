import React, { useEffect, useState } from 'react';
import {
  FileBarChart, Download, FileSpreadsheet, Printer, TrendingUp, TrendingDown, PiggyBank,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';
import { GlassCard, Button, Badge, SkeletonCard } from '../components/ui';

const PIE_COLORS = ['#10b981', '#8b5cf6', '#06b6d4', '#f59e0b', '#ec4899', '#3b82f6', '#ef4444'];

export default function ReportsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [period, setPeriod] = useState('MONTHLY');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async (p) => {
    setLoading(true);
    try {
      const res = await api.reports.get(p);
      setReport(res);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(period); }, [period]);

  const exportCsv = () => {
    if (!report?.transactions?.length) {
      toast.error('No transactions to export for this period');
      return;
    }
    const headers = ['Date', 'Title', 'Type', 'Category', 'Member', 'Payment Method', `Amount (${currency})`];
    const rows = report.transactions.map((t) => [
      t.date,
      `"${String(t.title || '').replace(/"/g, '""')}"`,
      t.type,
      `"${String(t.category || '').replace(/"/g, '""')}"`,
      `"${String(t.member || '').replace(/"/g, '""')}"`,
      t.paymentMethod,
      t.amount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FAMORA_${period}_Report_${report.startDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Excel-compatible CSV downloaded!');
  };

  const exportPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Financial Reports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Deep analytics across categories, members, savings, and time periods.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={FileSpreadsheet} onClick={exportCsv}>Export Excel (CSV)</Button>
          <Button icon={Printer} onClick={exportPdf}>Export PDF</Button>
        </div>
      </div>

      {/* Period Switcher */}
      <div className="flex flex-wrap gap-2 p-1 rounded-2xl bg-slate-200/70 dark:bg-white/5 w-fit print:hidden">
        {['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition ${
              period === p
                ? 'bg-gradient-to-r from-emerald-500 to-violet-600 text-white shadow'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white/10'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      ) : report && (
        <>
          <div className="text-xs text-slate-500">
            Report range: <strong className="text-slate-300">{report.startDate}</strong> to <strong className="text-slate-300">{report.endDate}</strong> · {report.transactionCount} transactions
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <GlassCard className="p-5">
              <div className="flex items-center justify-between"><span className="text-xs text-slate-500 uppercase">Total Income</span><TrendingUp className="w-4 h-4 text-emerald-500" /></div>
              <p className="text-2xl font-bold text-emerald-500 mt-2">{formatCurrency(report.totalIncome, currency)}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <div className="flex items-center justify-between"><span className="text-xs text-slate-500 uppercase">Total Expenses</span><TrendingDown className="w-4 h-4 text-rose-500" /></div>
              <p className="text-2xl font-bold text-rose-500 mt-2">{formatCurrency(report.totalExpense, currency)}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <div className="flex items-center justify-between"><span className="text-xs text-slate-500 uppercase">Net Savings</span><PiggyBank className="w-4 h-4 text-violet-400" /></div>
              <p className="text-2xl font-bold text-violet-400 mt-2">{formatCurrency(report.netSavings, currency)}</p>
            </GlassCard>
            <GlassCard className="p-5">
              <div className="flex items-center justify-between"><span className="text-xs text-slate-500 uppercase">Savings Rate</span><FileBarChart className="w-4 h-4 text-cyan-400" /></div>
              <p className="text-2xl font-bold text-cyan-400 mt-2">{Number(report.savingsRate || 0).toFixed(1)}%</p>
            </GlassCard>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <GlassCard className="p-6 lg:col-span-2">
              <h2 className="font-bold text-lg mb-4">Income vs Expense Trend</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.series || []}>
                    <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip formatter={(v) => formatCurrency(v, currency)} contentStyle={{ background: '#0B132B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12 }} />
                    <Legend />
                    <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-6">
              <h2 className="font-bold text-lg mb-4">Category Share</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={report.categoryAnalysis || []} dataKey="amount" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                      {(report.categoryAnalysis || []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2 max-h-28 overflow-y-auto">
                {(report.categoryAnalysis || []).slice(0, 5).map((c, i) => (
                  <div key={c.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      {c.name}
                    </span>
                    <span className="font-semibold">{c.percent}%</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Member Breakdown */}
          <GlassCard className="p-6">
            <h2 className="font-bold text-lg mb-4">Member-wise Expense Analysis</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(report.memberAnalysis || []).map((m) => (
                <div key={m.name} className="p-4 rounded-2xl bg-slate-100/70 dark:bg-white/5 border border-slate-200/60 dark:border-white/5">
                  <p className="font-semibold text-sm">{m.name}</p>
                  <p className="text-xl font-bold mt-1">{formatCurrency(m.amount, currency)}</p>
                  <Badge variant="violet" className="mt-2">{m.percent}% of spend</Badge>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Transaction Ledger */}
          <GlassCard className="p-6 overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg">Statement Breakdown</h2>
              <button onClick={exportCsv} className="text-xs font-semibold text-emerald-500 flex items-center gap-1 print:hidden">
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-slate-200/60 dark:border-white/10">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Title</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Member</th>
                  <th className="py-2.5 pr-4">Method</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
                {(report.transactions || []).slice(0, 30).map((t, i) => (
                  <tr key={i} className="hover:bg-white/5 transition">
                    <td className="py-2.5 pr-4 text-xs text-slate-400">{t.date}</td>
                    <td className="py-2.5 pr-4 font-medium">{t.title}</td>
                    <td className="py-2.5 pr-4 text-xs">{t.category}</td>
                    <td className="py-2.5 pr-4 text-xs">{t.member}</td>
                    <td className="py-2.5 pr-4 text-xs">{t.paymentMethod}</td>
                    <td className={`py-2.5 text-right font-bold ${t.type === 'INCOME' ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {t.type === 'INCOME' ? '+' : '-'}{formatCurrency(t.amount, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        </>
      )}
    </div>
  );
}
