import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Receipt, Plus, CheckCircle2, Trash2, Zap, Wifi, Home, Smartphone, ShieldCheck, Repeat, Power,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';
import { GlassCard, Button, Input, Select, Modal, Badge, EmptyState, SkeletonCard } from '../components/ui';

const billIcon = (type) => {
  switch ((type || '').toUpperCase()) {
    case 'ELECTRICITY': return Zap;
    case 'INTERNET': return Wifi;
    case 'RENT': return Home;
    case 'MOBILE': return Smartphone;
    case 'INSURANCE': return ShieldCheck;
    default: return Receipt;
  }
};

export default function BillsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [tab, setTab] = useState('bills');
  const [bills, setBills] = useState([]);
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBillModal, setShowBillModal] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);

  const [billForm, setBillForm] = useState({
    name: '', billType: 'ELECTRICITY', provider: '', amount: '', dueDate: '', frequency: 'MONTHLY', autoPay: false,
  });
  const [subForm, setSubForm] = useState({
    name: '', provider: '', category: 'OTT', amount: '', billingCycle: 'MONTHLY', nextBillingDate: '', paymentMethod: 'CARD', autoRenew: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [b, s] = await Promise.all([api.bills.list(), api.bills.subscriptions()]);
      setBills(Array.isArray(b) ? b : []);
      setSubs(Array.isArray(s) ? s : []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAddBill = async (e) => {
    e.preventDefault();
    try {
      await api.bills.create({ ...billForm, amount: Number(billForm.amount) });
      toast.success('Bill added!');
      setShowBillModal(false);
      setBillForm({ name: '', billType: 'ELECTRICITY', provider: '', amount: '', dueDate: '', frequency: 'MONTHLY', autoPay: false });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleMarkPaid = async (bill) => {
    try {
      await api.bills.markPaid(bill.id);
      toast.success(`${bill.name} marked as paid!`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteBill = async (bill) => {
    try {
      await api.bills.remove(bill.id);
      toast.success('Bill deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddSub = async (e) => {
    e.preventDefault();
    try {
      await api.bills.createSub({ ...subForm, amount: Number(subForm.amount) });
      toast.success('Subscription added!');
      setShowSubModal(false);
      setSubForm({ name: '', provider: '', category: 'OTT', amount: '', billingCycle: 'MONTHLY', nextBillingDate: '', paymentMethod: 'CARD', autoRenew: true });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleSub = async (sub) => {
    try {
      await api.bills.toggleSub(sub.id);
      toast.success(`${sub.name} ${sub.active ? 'paused' : 'resumed'}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteSub = async (sub) => {
    try {
      await api.bills.removeSub(sub.id);
      toast.success('Subscription removed');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const monthlySubCost = subs.filter((s) => s.active).reduce((sum, s) => {
    const amt = Number(s.amount || 0);
    return sum + (s.billingCycle === 'YEARLY' ? amt / 12 : s.billingCycle === 'QUARTERLY' ? amt / 3 : amt);
  }, 0);
  const dueBillsTotal = bills.filter((b) => b.status !== 'PAID').reduce((s, b) => s + Number(b.amount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Bills & Subscriptions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Never miss electricity, rent, internet, insurance, or OTT renewals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {tab === 'bills' ? (
            <Button icon={Plus} onClick={() => setShowBillModal(true)}>Add Bill</Button>
          ) : (
            <Button icon={Plus} onClick={() => setShowSubModal(true)}>Add Subscription</Button>
          )}
        </div>
      </div>

      {/* Summary & Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-slate-500">Unpaid / Upcoming Bills</p>
          <p className="text-2xl font-bold text-amber-500 mt-2">{formatCurrency(dueBillsTotal, currency)}</p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-slate-500">Monthly Subscriptions</p>
          <p className="text-2xl font-bold text-violet-400 mt-2">{formatCurrency(Math.round(monthlySubCost), currency)}/mo</p>
        </GlassCard>
        <GlassCard className="p-5">
          <p className="text-xs uppercase tracking-wider text-slate-500">Overdue Alerts</p>
          <p className="text-2xl font-bold text-rose-500 mt-2">{bills.filter((b) => b.status === 'OVERDUE').length}</p>
        </GlassCard>
      </div>

      <div className="flex gap-2 p-1 rounded-2xl bg-slate-200/70 dark:bg-white/5 w-fit">
        <button
          onClick={() => setTab('bills')}
          className={`px-5 py-2 rounded-xl text-sm font-semibold transition ${tab === 'bills' ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
        >
          Household Bills ({bills.length})
        </button>
        <button
          onClick={() => setTab('subs')}
          className={`px-5 py-2 rounded-xl text-sm font-semibold transition ${tab === 'subs' ? 'bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'}`}
        >
          OTT & Subscriptions ({subs.length})
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      ) : tab === 'bills' ? (
        bills.length === 0 ? (
          <EmptyState icon={Receipt} title="No bills added" description="Track electricity, water, internet, rent, and insurance reminders." action={<Button onClick={() => setShowBillModal(true)}>Add First Bill</Button>} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {bills.map((b, i) => {
              const Icon = billIcon(b.billType);
              return (
                <motion.div key={b.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <GlassCard className="p-5 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-sm">{b.name}</h3>
                            <p className="text-xs text-slate-500">{b.provider || b.billType} · {b.frequency}</p>
                          </div>
                        </div>
                        <Badge variant={b.status === 'PAID' ? 'emerald' : b.status === 'OVERDUE' ? 'rose' : 'amber'}>{b.status}</Badge>
                      </div>
                      <div className="mt-4 flex items-baseline justify-between">
                        <p className="text-2xl font-bold">{formatCurrency(b.amount, currency)}</p>
                        <p className="text-xs text-slate-500">Due {formatDate(b.dueDate)}</p>
                      </div>
                      {b.autoPay && <p className="text-[11px] text-emerald-500 mt-1.5 font-medium">Auto-pay enabled</p>}
                    </div>
                    <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-slate-200/60 dark:border-white/5">
                      {b.status !== 'PAID' && (
                        <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => handleMarkPaid(b)}>Mark Paid</Button>
                      )}
                      <button onClick={() => handleDeleteBill(b)} className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </GlassCard>
                </motion.div>
              );
            })}
          </div>
        )
      ) : subs.length === 0 ? (
        <EmptyState icon={Repeat} title="No subscriptions tracked" description="Keep tabs on Netflix, Prime, Spotify, cloud storage, and gym passes." action={<Button onClick={() => setShowSubModal(true)}>Add Subscription</Button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {subs.map((s, i) => (
            <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <GlassCard className={`p-5 flex flex-col justify-between h-full ${!s.active ? 'opacity-60' : ''}`}>
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
                        <Repeat className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm">{s.name}</h3>
                        <p className="text-xs text-slate-500">{s.category} · {s.billingCycle}</p>
                      </div>
                    </div>
                    <Badge variant={s.active ? 'violet' : 'slate'}>{s.active ? 'Active' : 'Paused'}</Badge>
                  </div>
                  <div className="mt-4 flex items-baseline justify-between">
                    <p className="text-2xl font-bold">{formatCurrency(s.amount, currency)}</p>
                    <p className="text-xs text-slate-500">Next {formatDate(s.nextBillingDate)}</p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-slate-200/60 dark:border-white/5">
                  <Button size="sm" variant="secondary" icon={Power} onClick={() => handleToggleSub(s)}>{s.active ? 'Pause' : 'Resume'}</Button>
                  <button onClick={() => handleDeleteSub(s)} className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"><Trash2 className="w-4 h-4" /></button>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}

      {/* Bill Modal */}
      <Modal open={showBillModal} onClose={() => setShowBillModal(false)} title="Add Household Bill">
        <form onSubmit={handleAddBill} className="space-y-4">
          <Input label="Bill Name" required value={billForm.name} onChange={(e) => setBillForm({ ...billForm, name: e.target.value })} placeholder="e.g. BESCOM Electricity" />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={billForm.billType} onChange={(e) => setBillForm({ ...billForm, billType: e.target.value })}>
              <option value="ELECTRICITY">Electricity</option><option value="WATER">Water</option><option value="INTERNET">Internet</option>
              <option value="RENT">Rent</option><option value="MOBILE">Mobile</option><option value="INSURANCE">Insurance</option><option value="GAS">Gas</option>
            </Select>
            <Input label="Provider" value={billForm.provider} onChange={(e) => setBillForm({ ...billForm, provider: e.target.value })} placeholder="BESCOM" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label={`Amount (${currency})`} type="number" step="0.01" required value={billForm.amount} onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })} />
            <Input label="Due Date" type="date" required value={billForm.dueDate} onChange={(e) => setBillForm({ ...billForm, dueDate: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={billForm.autoPay} onChange={(e) => setBillForm({ ...billForm, autoPay: e.target.checked })} className="accent-emerald-500" />
            Auto-pay enabled
          </label>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowBillModal(false)}>Cancel</Button><Button type="submit">Save Bill</Button></div>
        </form>
      </Modal>

      {/* Subscription Modal */}
      <Modal open={showSubModal} onClose={() => setShowSubModal(false)} title="Add Subscription">
        <form onSubmit={handleAddSub} className="space-y-4">
          <Input label="Service Name" required value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} placeholder="e.g. Netflix Family 4K" />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={subForm.category} onChange={(e) => setSubForm({ ...subForm, category: e.target.value })}>
              <option value="OTT">OTT</option><option value="MUSIC">Music</option><option value="CLOUD">Cloud</option>
              <option value="FITNESS">Fitness</option><option value="SOFTWARE">Software</option><option value="OTHER">Other</option>
            </Select>
            <Select label="Billing Cycle" value={subForm.billingCycle} onChange={(e) => setSubForm({ ...subForm, billingCycle: e.target.value })}>
              <option value="MONTHLY">Monthly</option><option value="QUARTERLY">Quarterly</option><option value="YEARLY">Yearly</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label={`Amount (${currency})`} type="number" step="0.01" required value={subForm.amount} onChange={(e) => setSubForm({ ...subForm, amount: e.target.value })} />
            <Input label="Next Billing Date" type="date" required value={subForm.nextBillingDate} onChange={(e) => setSubForm({ ...subForm, nextBillingDate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2"><Button variant="secondary" type="button" onClick={() => setShowSubModal(false)}>Cancel</Button><Button type="submit">Save Subscription</Button></div>
        </form>
      </Modal>
    </div>
  );
}
