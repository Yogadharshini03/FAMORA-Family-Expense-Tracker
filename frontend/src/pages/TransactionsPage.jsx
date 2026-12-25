import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Paperclip,
  Pencil,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { api, resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  GlassCard,
  Modal,
  PageHeader,
  StatCard,
} from '../components/ui';
import { formatCurrency, formatDate, PAYMENT_METHODS } from '../utils/format';

const EMPTY_FORM = {
  title: '', amount: '', type: 'EXPENSE', categoryId: '', familyMemberId: '',
  transactionDate: new Date().toISOString().slice(0, 10),
  paymentMethod: 'UPI', description: '', isShared: true, isRecurring: false, frequency: 'MONTHLY',
};

export default function TransactionsPage() {
  const { currency, hideAmounts } = useAuth();
  const toast = useToast();

  const [txs, setTxs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '', type: '', categoryId: '', memberId: '', paymentMethod: '', startDate: '', endDate: '',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [receiptFile, setReceiptFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const [txList, catList, fam] = await Promise.all([
        api.get(`/transactions?${params}`),
        api.get('/categories'),
        api.get('/family'),
      ]);
      setTxs(txList || []);
      setCategories(catList || []);
      setMembers(fam?.members || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filters.type, filters.categoryId, filters.memberId, filters.paymentMethod, filters.startDate, filters.endDate]);

  const openCreate = (type = 'EXPENSE') => {
    setEditing(null);
    setReceiptFile(null);
    setForm({ ...EMPTY_FORM, type });
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setReceiptFile(null);
    setForm({
      title: t.title,
      amount: t.amount,
      type: t.type,
      categoryId: t.categoryId || '',
      familyMemberId: t.familyMemberId || '',
      transactionDate: t.transactionDate,
      paymentMethod: t.paymentMethod,
      description: t.description || '',
      isShared: Boolean(t.isShared),
      isRecurring: Boolean(t.isRecurring),
      frequency: 'MONTHLY',
    });
    setModalOpen(true);
  };

  const suggestCat = async () => {
    if (!form.title.trim()) return;
    try {
      const res = await api.get(`/transactions/suggest-category?title=${encodeURIComponent(form.title)}`);
      if (res?.id || res?.categoryId) {
        setForm((f) => ({ ...f, categoryId: res.id || res.categoryId, type: res.type || f.type }));
        toast.info(`Suggested category: ${res.name || res.categoryName}`);
      }
    } catch {}
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      let receiptUrl = editing?.receiptUrl || null;
      let receiptFileName = editing?.receiptFileName || null;
      if (receiptFile) {
        const fd = new FormData();
        fd.append('file', receiptFile);
        const uploaded = await api.upload('/files/receipts', fd);
        receiptUrl = uploaded?.url || receiptUrl;
        receiptFileName = uploaded?.fileName || receiptFile.name;
      }
      const payload = {
        ...form,
        amount: Number(form.amount),
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        familyMemberId: form.familyMemberId ? Number(form.familyMemberId) : null,
        recurringFrequency: form.isRecurring ? form.frequency : null,
        receiptUrl,
        receiptFileName,
      };
      if (editing) {
        await api.put(`/transactions/${editing.id}`, payload);
      } else {
        await api.post('/transactions', payload);
      }
      toast.success(editing ? 'Transaction updated!' : 'Transaction added!');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.del(`/transactions/${deleteTarget.id}`);
      toast.success('Transaction deleted');
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const totalInc = txs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0);
  const totalExp = txs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0);

  return (
    <div>
      <PageHeader
        title="Transactions"
        subtitle="Full ledger with smart categorization, receipt attachments, and date filtering."
        actions={
          <>
            <button onClick={() => openCreate('INCOME')} className="btn-secondary text-emerald-500">
              <Plus className="h-4 w-4" /> Add Income
            </button>
            <button onClick={() => openCreate('EXPENSE')} className="btn-primary">
              <Plus className="h-4 w-4" /> Add Expense
            </button>
          </>
        }
      />

      {/* Summary Cards */}
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total Income" value={totalInc} currency={currency} hidden={hideAmounts} icon={ArrowDownLeft} tone="emerald" />
        <StatCard label="Total Expenses" value={totalExp} currency={currency} hidden={hideAmounts} icon={ArrowUpRight} tone="rose" />
        <StatCard label="Net Cashflow" value={totalInc - totalExp} currency={currency} hidden={hideAmounts} icon={Wallet} tone="violet" subtitle={`${txs.length} transactions`} />
      </div>

      {/* Filters */}
      <GlassCard className="mb-5 p-4">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input-field pl-9" placeholder="Search title, category..." value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          </div>
          <select className="input-field" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
            <option value="">All Types</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expense</option>
          </select>
          <select className="input-field" value={filters.categoryId} onChange={(e) => setFilters({ ...filters, categoryId: e.target.value })}>
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input-field" value={filters.memberId} onChange={(e) => setFilters({ ...filters, memberId: e.target.value })}>
            <option value="">All Members</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.displayName}</option>)}
          </select>
          <select className="input-field" value={filters.paymentMethod} onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value })}>
            <option value="">All Methods</option>
            {PAYMENT_METHODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <input type="date" className="input-field xl:col-span-2" value={filters.startDate} onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} title="From date" />
          <input type="date" className="input-field xl:col-span-2" value={filters.endDate} onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} title="To date" />
          <button type="button" onClick={() => setFilters({ search: '', type: '', categoryId: '', memberId: '', paymentMethod: '', startDate: '', endDate: '' })} className="btn-secondary xl:col-span-2 text-xs">
            Reset Filters
          </button>
        </form>
      </GlassCard>

      {/* Desktop Table & Mobile Cards */}
      <GlassCard className="overflow-hidden">
        {txs.length === 0 && !loading ? (
          <div className="p-6">
            <EmptyState
              title="No transactions found"
              description="Try adjusting your filters or record your first income/expense entry."
              action={<button onClick={() => openCreate('EXPENSE')} className="btn-primary"><Plus className="h-4 w-4" /> Add Transaction</button>}
            />
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <tr>
                    <th className="px-5 py-3.5">Transaction</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Member</th>
                    <th className="px-4 py-3.5">Method</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5 text-right">Amount</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-white/[0.04]">
                  {txs.map((t) => (
                    <tr key={t.id} className="transition hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{t.title}</span>
                          {t.isRecurring && <Repeat className="h-3.5 w-3.5 text-violet-400" title="Recurring" />}
                          {t.isFlaggedUnusual && <AlertTriangle className="h-3.5 w-3.5 text-amber-400" title="Unusual spend" />}
                          {t.receiptUrl && (
                            <a href={resolveAssetUrl(t.receiptUrl)} target="_blank" rel="noreferrer" className="text-emerald-500 hover:text-emerald-400" title="View Receipt">
                              <Paperclip className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                        {t.description && <div className="truncate max-w-xs text-xs text-slate-400">{t.description}</div>}
                      </td>
                      <td className="px-4 py-3.5"><Badge tone={t.type === 'INCOME' ? 'emerald' : 'neutral'}>{t.categoryName || 'General'}</Badge></td>
                      <td className="px-4 py-3.5 text-xs font-medium">{t.familyMemberName || t.memberName || 'Family'}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">{(t.paymentMethod || '').replace('_', ' ')}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">{formatDate(t.transactionDate)}</td>
                      <td className={`px-4 py-3.5 text-right font-bold tabular-nums whitespace-nowrap ${t.type === 'INCOME' ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {hideAmounts ? '••••' : `${t.type === 'INCOME' ? '+' : '-'}${formatCurrency(t.amount, currency)}`}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button onClick={() => openEdit(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-500 dark:hover:bg-white/10"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => setDeleteTarget(t)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Transaction Cards */}
            <div className="md:hidden divide-y divide-slate-200/60 dark:divide-white/[0.05]">
              {txs.map((t) => (
                <div key={t.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{t.categoryName || 'General'} · {formatDate(t.transactionDate)}</div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button onClick={() => openEdit(t)} className="text-[11px] font-semibold text-emerald-500">Edit</button>
                      <button onClick={() => setDeleteTarget(t)} className="text-[11px] font-semibold text-rose-500">Delete</button>
                      {t.receiptUrl && (
                        <a href={resolveAssetUrl(t.receiptUrl)} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-violet-400">Receipt</a>
                      )}
                    </div>
                  </div>
                  <div className={`text-sm font-extrabold tabular-nums shrink-0 ${t.type === 'INCOME' ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {hideAmounts ? '••••' : `${t.type === 'INCOME' ? '+' : '-'}${formatCurrency(t.amount, currency)}`}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </GlassCard>

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Transaction' : 'Add Transaction'} subtitle="Record income or expense with optional receipt attachment." size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {['EXPENSE', 'INCOME'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setForm({ ...form, type })}
                className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                  form.type === type
                    ? type === 'INCOME' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500' : 'border-rose-500 bg-rose-500/15 text-rose-500'
                    : 'border-slate-200 dark:border-white/10 text-slate-500'
                }`}
              >
                {type === 'INCOME' ? '+ Income' : '− Expense'}
              </button>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="label-text">Title</label>
                <button type="button" onClick={suggestCat} className="flex items-center gap-1 text-[11px] font-semibold text-violet-400 hover:underline">
                  <Sparkles className="h-3 w-3" /> Smart Suggest Category
                </button>
              </div>
              <input required className="input-field" placeholder="e.g., BigBasket Groceries" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Amount ({currency})</label>
              <input type="number" step="0.01" required className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Date</label>
              <input type="date" required className="input-field" value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} />
            </div>
            <div>
              <label className="label-text">Category</label>
              <select className="input-field" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <option value="">Select category</option>
                {categories.filter((c) => c.type === form.type).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Family Member</label>
              <select className="input-field" value={form.familyMemberId} onChange={(e) => setForm({ ...form, familyMemberId: e.target.value })}>
                <option value="">Select member</option>
                {members.map((m) => <option key={m.id} value={m.id}>{m.displayName}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Payment Method</label>
              <select className="input-field" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                {PAYMENT_METHODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label-text">Receipt Attachment</label>
              <label className="input-field flex items-center gap-2 cursor-pointer text-xs">
                <Upload className="h-4 w-4 text-emerald-500" />
                <span className="truncate">{receiptFile ? receiptFile.name : editing?.receiptFileName || 'Upload PNG/JPG/PDF'}</span>
                <input type="file" accept=".png,.jpg,.jpeg,.webp,.pdf" className="hidden" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} />
              </label>
            </div>
          </div>

          <div>
            <label className="label-text">Description</label>
            <textarea rows={2} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional notes..." />
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isShared} onChange={(e) => setForm({ ...form, isShared: e.target.checked })} /> Shared household expense</label>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={form.isRecurring} onChange={(e) => setForm({ ...form, isRecurring: e.target.checked })} /> Recurring transaction</label>
            {form.isRecurring && (
              <select className="input-field w-36 py-1.5 text-xs" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="YEARLY">Yearly</option>
              </select>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Transaction'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Transaction"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
      />
    </div>
  );
}
