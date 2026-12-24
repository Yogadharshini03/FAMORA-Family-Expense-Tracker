import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, GlassCard, Modal, PageHeader } from '../components/ui';
import { formatCurrency } from '../utils/format';

export default function BudgetsPage() {
  const { currency, hideAmounts } = useAuth();
  const toast = useToast();
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', categoryId: '', amountLimit: '', periodType: 'MONTHLY', alertThresholdPercent: 80, notes: '' });

  const load = async () => {
    const [b, c] = await Promise.all([api.get('/budgets'), api.get('/categories?type=EXPENSE')]);
    setBudgets(b);
    setCategories(c);
  };

  useEffect(() => { load().catch((e) => toast.error(e.message)); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/budgets', { ...form, amountLimit: Number(form.amountLimit) });
      toast.success('Budget created!');
      setOpen(false);
      setForm({ name: '', categoryId: '', amountLimit: '', periodType: 'MONTHLY', alertThresholdPercent: 80, notes: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this budget?')) return;
    await api.del(`/budgets/${id}`);
    toast.success('Budget deleted');
    load();
  };

  return (
    <div>
      <PageHeader
        title="Smart Budgets"
        subtitle="Set monthly or category-wise limits and get proactive overspending alerts."
        actions={<button onClick={() => setOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> Create Budget</button>}
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {budgets.map((b) => {
          const spent = b.spent ?? b.spentAmount ?? 0;
          const remaining = b.remaining ?? b.remainingAmount ?? 0;
          const util = b.utilization ?? b.utilizationPercent ?? 0;
          const color = b.color || b.categoryColor || '#10b981';
          const status = b.status || 'ON_TRACK';
          return (
          <GlassCard key={b.id} hover className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold">{b.name}</h3>
                  <p className="text-xs text-slate-500">{b.categoryName || 'Overall Family'} · {b.periodType}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={status === 'EXCEEDED' ? 'rose' : status === 'WARNING' ? 'amber' : 'emerald'}>
                    {status === 'EXCEEDED' && <AlertTriangle className="h-3 w-3" />}
                    {status.replace('_', ' ')}
                  </Badge>
                  <button onClick={() => handleDelete(b.id)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>

              <div className="mt-5 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold">{hideAmounts ? '••••' : formatCurrency(spent, currency)}</span>
                <span className="text-xs text-slate-500">of {hideAmounts ? '••••' : formatCurrency(b.amountLimit, currency)}</span>
              </div>
              <div className="mt-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min(100, util)}%`,
                    backgroundColor: status === 'EXCEEDED' ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : color,
                  }}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-between text-xs text-slate-500 border-t border-slate-200/70 dark:border-white/[0.06] pt-3">
              <span>{util}% utilized</span>
              <span className={Number(remaining) < 0 ? 'text-rose-500 font-semibold' : 'text-emerald-500 font-semibold'}>
                {hideAmounts ? '••••' : (Number(remaining) < 0 ? `${formatCurrency(Math.abs(remaining), currency)} over` : `${formatCurrency(remaining, currency)} left`)}
              </span>
            </div>
          </GlassCard>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Smart Budget">
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className="label-text">Budget Name</label><input required className="input-field" placeholder="Groceries Monthly" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Category</label>
              <select className="input-field" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Overall Family Budget</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="label-text">Limit ({currency})</label><input type="number" required className="input-field" value={form.amountLimit} onChange={(e) => setForm({ ...form, amountLimit: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-text">Period</label>
              <select className="input-field" value={form.periodType} onChange={(e) => setForm({ ...form, periodType: e.target.value })}>
                <option value="MONTHLY">Monthly</option>
                <option value="WEEKLY">Weekly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            </div>
            <div><label className="label-text">Alert Threshold (%)</label><input type="number" min="10" max="100" className="input-field" value={form.alertThresholdPercent} onChange={(e) => setForm({ ...form, alertThresholdPercent: Number(e.target.value) })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Budget</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
