import React, { useEffect, useState } from 'react';
import { PiggyBank, Plus, TrendingDown, Wallet } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  BudgetProgressCard,
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  StatCard,
} from '../components/ui';

export default function BudgetsPage() {
  const { currency, hideAmounts } = useAuth();
  const toast = useToast();
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', categoryId: '', amountLimit: '', periodType: 'MONTHLY', alertThresholdPercent: 80, notes: '' });

  const load = async () => {
    const [b, c] = await Promise.all([api.get('/budgets'), api.get('/categories')]);
    setBudgets(b || []);
    setCategories((c || []).filter((x) => x.type === 'EXPENSE'));
  };

  useEffect(() => { load().catch((e) => toast.error(e.message)); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await api.post('/budgets', {
        ...form,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        amountLimit: Number(form.amountLimit),
      });
      toast.success('Budget created!');
      setOpen(false);
      setForm({ name: '', categoryId: '', amountLimit: '', periodType: 'MONTHLY', alertThresholdPercent: 80, notes: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.del(`/budgets/${deleteTarget.id}`);
      toast.success('Budget deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const totalLimit = budgets.reduce((s, b) => s + Number(b.amountLimit || 0), 0);
  const totalSpent = budgets.reduce((s, b) => s + Number(b.spent ?? b.spentAmount ?? 0), 0);

  return (
    <div>
      <PageHeader
        title="Smart Budgets"
        subtitle="Set monthly or category-wise limits with proactive overspending warnings."
        actions={<button onClick={() => setOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> Create Budget</button>}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Budgeted" value={totalLimit} currency={currency} hidden={hideAmounts} icon={Wallet} tone="emerald" subtitle={`${budgets.length} active budgets`} />
        <StatCard label="Total Spent" value={totalSpent} currency={currency} hidden={hideAmounts} icon={TrendingDown} tone="rose" />
        <StatCard label="Remaining" value={totalLimit - totalSpent} currency={currency} hidden={hideAmounts} icon={PiggyBank} tone="violet" />
      </div>

      {budgets.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title="No budgets yet"
          description="Create your first monthly or category budget to track spending limits."
          action={<button onClick={() => setOpen(true)} className="btn-primary"><Plus className="h-4 w-4" /> Create Budget</button>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {budgets.map((b) => (
            <BudgetProgressCard
              key={b.id}
              budget={b}
              currency={currency}
              hidden={hideAmounts}
              onDelete={() => setDeleteTarget(b)}
            />
          ))}
        </div>
      )}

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

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Budget"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
