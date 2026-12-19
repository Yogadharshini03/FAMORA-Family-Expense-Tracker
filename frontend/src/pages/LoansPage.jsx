import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Landmark, Plus, Calculator, Trash2, CheckCircle2, Calendar, TrendingDown,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';
import { GlassCard, Button, Input, Select, Modal, Badge, ProgressBar, EmptyState, SkeletonCard } from '../components/ui';

export default function LoansPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [payLoan, setPayLoan] = useState(null);
  const [payAmount, setPayAmount] = useState('');

  // Interactive EMI Calculator state
  const [calc, setCalc] = useState({ principal: 2500000, rate: 8.5, months: 180 });
  const r = calc.rate / 1200;
  const pow = Math.pow(1 + r, calc.months);
  const emi = r > 0 ? (calc.principal * r * pow) / (pow - 1) : calc.principal / Math.max(1, calc.months);
  const totalPay = emi * calc.months;
  const totalInterest = Math.max(0, totalPay - calc.principal);

  const [form, setForm] = useState({
    name: '', lender: '', loanType: 'HOME', principalAmount: '', interestRate: '8.5', tenureMonths: '120', remainingBalance: '', dueDayOfMonth: '5',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.loans.list();
      setLoans(Array.isArray(res) ? res : []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const totalDebt = loans.filter((l) => l.status === 'ACTIVE').reduce((s, l) => s + Number(l.remainingBalance || 0), 0);
  const monthlyEmiSum = loans.filter((l) => l.status === 'ACTIVE').reduce((s, l) => s + Number(l.monthlyEmi || 0), 0);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await api.loans.create({
        ...form,
        principalAmount: Number(form.principalAmount),
        interestRate: Number(form.interestRate),
        tenureMonths: Number(form.tenureMonths),
        remainingBalance: form.remainingBalance ? Number(form.remainingBalance) : Number(form.principalAmount),
        dueDayOfMonth: Number(form.dueDayOfMonth || 5),
      });
      toast.success('Loan added to tracker!');
      setShowAdd(false);
      setForm({ name: '', lender: '', loanType: 'HOME', principalAmount: '', interestRate: '8.5', tenureMonths: '120', remainingBalance: '', dueDayOfMonth: '5' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handlePayEmi = async (e) => {
    e.preventDefault();
    try {
      await api.loans.payEmi(payLoan.id, { amountPaid: Number(payAmount), paymentMethod: 'BANK_TRANSFER' });
      toast.success('EMI payment recorded!');
      setPayLoan(null);
      setPayAmount('');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (loan) => {
    if (!confirm(`Delete loan "${loan.name}"?`)) return;
    try {
      await api.loans.remove(loan.id);
      toast.success('Loan deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Loans & EMI Tracker</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor balances, record EMI payments, and plan repayments with the live calculator.
          </p>
        </div>
        <Button icon={Plus} onClick={() => setShowAdd(true)}>Add Loan</Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Remaining Debt</p>
          <p className="text-2xl font-bold mt-2 text-rose-500">{formatCurrency(totalDebt, currency, user?.privacyHideAmounts)}</p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Monthly EMI Load</p>
          <p className="text-2xl font-bold mt-2 text-amber-500">{formatCurrency(monthlyEmiSum, currency, user?.privacyHideAmounts)}</p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Active Loans</p>
          <p className="text-2xl font-bold mt-2">{loans.filter((l) => l.status === 'ACTIVE').length}</p>
        </GlassCard>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Active Loans */}
        <div className="xl:col-span-2 space-y-4">
          {loading ? (
            <><SkeletonCard /><SkeletonCard /></>
          ) : loans.length === 0 ? (
            <EmptyState
              icon={Landmark}
              title="No active loans"
              description="Debt-free! Or add a home, vehicle, or education loan to track EMIs."
              action={<Button icon={Plus} onClick={() => setShowAdd(true)}>Add Loan</Button>}
            />
          ) : (
            loans.map((loan, i) => {
              const paidPct = Number(loan.paidPercent ?? loan.progress ?? (loan.principalAmount > 0
                ? ((loan.principalAmount - loan.remainingBalance) / loan.principalAmount) * 100
                : 0));
              const history = loan.recentPayments || loan.payments || [];
              return (
                <motion.div key={loan.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <GlassCard className="p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-violet-600 flex items-center justify-center text-white">
                          <Landmark className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{loan.name}</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {loan.lender || 'Lender'} · {loan.interestRate}% p.a. · {loan.loanType}
                          </p>
                        </div>
                      </div>
                      <Badge variant={loan.status === 'PAID_OFF' ? 'emerald' : 'amber'}>{loan.status}</Badge>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 text-sm">
                      <div>
                        <p className="text-[11px] text-slate-500 uppercase">Principal</p>
                        <p className="font-semibold mt-0.5">{formatCurrency(loan.principalAmount, currency, user?.privacyHideAmounts)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 uppercase">Remaining</p>
                        <p className="font-semibold text-rose-500 mt-0.5">{formatCurrency(loan.remainingBalance, currency, user?.privacyHideAmounts)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 uppercase">Monthly EMI</p>
                        <p className="font-semibold text-amber-500 mt-0.5">{formatCurrency(loan.monthlyEmi, currency)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 uppercase">Next Due</p>
                        <p className="font-semibold mt-0.5 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-violet-400" />
                          {loan.nextDueDate ? formatDate(loan.nextDueDate) : `${loan.dueDayOfMonth}th`}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-500">Repayment Progress</span>
                        <span className="font-semibold text-emerald-500">{paidPct.toFixed(1)}% paid</span>
                      </div>
                      <ProgressBar value={paidPct} color="emerald" />
                    </div>

                    {history.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-white/5">
                        <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-2">Recent EMI History</p>
                        <div className="flex flex-wrap gap-2">
                          {history.slice(0, 3).map((p) => (
                            <span key={p.id} className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/5 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                              {formatDate(p.paymentDate)} · {formatCurrency(p.amountPaid, currency)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-slate-200/60 dark:border-white/5">
                      {loan.status !== 'PAID_OFF' && (
                        <Button size="sm" icon={TrendingDown} onClick={() => { setPayLoan(loan); setPayAmount(String(loan.monthlyEmi || '')); }}>
                          Record EMI Payment
                        </Button>
                      )}
                      <button onClick={() => handleDelete(loan)} className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Interactive EMI Calculator */}
        <GlassCard className="p-6 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <Calculator className="w-5 h-5 text-emerald-500" />
            <h2 className="font-bold text-lg">EMI Calculator</h2>
          </div>

          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Principal', value: calc.principal },
                    { name: 'Interest', value: Math.round(totalInterest) },
                  ]}
                  innerRadius={52}
                  outerRadius={72}
                  paddingAngle={4}
                  dataKey="value"
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#8b5cf6" />
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v, currency)} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="text-center mb-5">
            <p className="text-xs text-slate-500 uppercase tracking-wider">Estimated Monthly EMI</p>
            <p className="text-3xl font-extrabold text-emerald-500 mt-1">{formatCurrency(Math.round(emi), currency)}</p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Loan Amount</span>
                <span className="font-semibold">{formatCurrency(calc.principal, currency)}</span>
              </div>
              <input type="range" min="100000" max="15000000" step="50000" value={calc.principal} onChange={(e) => setCalc({ ...calc, principal: Number(e.target.value) })} className="w-full accent-emerald-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Interest Rate (% p.a.)</span>
                <span className="font-semibold">{calc.rate}%</span>
              </div>
              <input type="range" min="4" max="20" step="0.1" value={calc.rate} onChange={(e) => setCalc({ ...calc, rate: Number(e.target.value) })} className="w-full accent-violet-500" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Tenure</span>
                <span className="font-semibold">{calc.months} months ({(calc.months / 12).toFixed(1)} yrs)</span>
              </div>
              <input type="range" min="6" max="360" step="6" value={calc.months} onChange={(e) => setCalc({ ...calc, months: Number(e.target.value) })} className="w-full accent-cyan-500" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-slate-200/70 dark:border-white/10 text-xs">
            <div>
              <p className="text-slate-500">Total Interest</p>
              <p className="font-bold text-violet-400 mt-0.5">{formatCurrency(Math.round(totalInterest), currency)}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-500">Total Payable</p>
              <p className="font-bold mt-0.5">{formatCurrency(Math.round(totalPay), currency)}</p>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Add Loan Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Loan / EMI">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Loan Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. HDFC Home Loan" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Lender / Bank" value={form.lender} onChange={(e) => setForm({ ...form, lender: e.target.value })} placeholder="HDFC Bank" />
            <Select label="Loan Type" value={form.loanType} onChange={(e) => setForm({ ...form, loanType: e.target.value })}>
              <option value="HOME">Home</option><option value="VEHICLE">Vehicle</option>
              <option value="EDUCATION">Education</option><option value="PERSONAL">Personal</option><option value="OTHER">Other</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label={`Principal (${currency})`} type="number" required value={form.principalAmount} onChange={(e) => setForm({ ...form, principalAmount: e.target.value })} />
            <Input label="Remaining Balance" type="number" value={form.remainingBalance} onChange={(e) => setForm({ ...form, remainingBalance: e.target.value })} placeholder="Same as principal" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Rate (%)" type="number" step="0.01" required value={form.interestRate} onChange={(e) => setForm({ ...form, interestRate: e.target.value })} />
            <Input label="Tenure (Mo)" type="number" required value={form.tenureMonths} onChange={(e) => setForm({ ...form, tenureMonths: e.target.value })} />
            <Input label="Due Day" type="number" min="1" max="28" value={form.dueDayOfMonth} onChange={(e) => setForm({ ...form, dueDayOfMonth: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button type="submit">Save Loan</Button>
          </div>
        </form>
      </Modal>

      {/* Record EMI Modal */}
      <Modal open={!!payLoan} onClose={() => setPayLoan(null)} title={`Record EMI — ${payLoan?.name || ''}`}>
        <form onSubmit={handlePayEmi} className="space-y-4">
          <Input label={`Amount Paid (${currency})`} type="number" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setPayLoan(null)}>Cancel</Button>
            <Button type="submit">Confirm Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
