import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target, Plus, Trash2, Trophy, Sparkles, Calendar, TrendingUp, Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';
import { GlassCard, Button, Input, Select, Modal, Badge, ProgressBar, EmptyState, AnimatedCounter, SkeletonCard } from '../components/ui';

const PRESET_GOALS = [
  { name: 'Emergency Fund', category: 'Emergency', color: '#10b981' },
  { name: 'Family Vacation', category: 'Travel', color: '#8b5cf6' },
  { name: 'New Vehicle', category: 'Vehicle', color: '#f59e0b' },
  { name: 'Education Fund', category: 'Education', color: '#06b6d4' },
  { name: 'House Purchase', category: 'Home', color: '#ec4899' },
];

export default function SavingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [contribGoal, setContribGoal] = useState(null);
  const [contribAmount, setContribAmount] = useState('');
  const [celebrate, setCelebrate] = useState(null);

  const [form, setForm] = useState({
    name: '', category: 'Emergency', color: '#10b981', targetAmount: '', currentAmount: '0', targetDate: '', monthlyContribution: '', notes: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.savings.list();
      setGoals(Array.isArray(res) ? res : []);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const totalTarget = goals.reduce((s, g) => s + Number(g.targetAmount || 0), 0);
  const totalSaved = goals.reduce((s, g) => s + Number(g.currentAmount || 0), 0);
  const completedCount = goals.filter((g) => g.status === 'COMPLETED').length;
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.savings.create({
        ...form,
        targetAmount: Number(form.targetAmount),
        currentAmount: Number(form.currentAmount || 0),
        monthlyContribution: Number(form.monthlyContribution || 0),
        targetDate: form.targetDate || null,
      });
      toast.success('Savings goal created!');
      setShowCreate(false);
      setForm({ name: '', category: 'Emergency', color: '#10b981', targetAmount: '', currentAmount: '0', targetDate: '', monthlyContribution: '', notes: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    if (!contribGoal || !contribAmount) return;
    try {
      const res = await api.savings.contribute(contribGoal.id, { amount: Number(contribAmount) });
      const nowDone = res?.status === 'COMPLETED' || Number(res?.currentAmount) >= Number(res?.targetAmount);
      const wasDone = contribGoal.status === 'COMPLETED';
      setContribGoal(null);
      setContribAmount('');
      if (!wasDone && nowDone) {
        setCelebrate(contribGoal.name);
        setTimeout(() => setCelebrate(null), 4500);
      } else {
        toast.success('Contribution added to goal!');
      }
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (g) => {
    if (!confirm(`Delete goal "${g.name}"?`)) return;
    try {
      await api.savings.remove(g.id);
      toast.success('Goal removed');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Goal Completion Celebration Overlay */}
      <AnimatePresence>
        {celebrate && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-violet-600 text-white shadow-2xl flex items-center gap-3"
          >
            <Trophy className="w-7 h-7 text-amber-300 animate-bounce" />
            <div>
              <p className="font-bold text-base">Goal Completed! 🎉</p>
              <p className="text-xs text-white/90">Your family hit 100% of "{celebrate}"!</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Savings Goals</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Plan milestones together and watch your family wealth grow.
          </p>
        </div>
        <Button icon={Plus} onClick={() => setShowCreate(true)}>New Savings Goal</Button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <GlassCard className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Total Saved</p>
            <Wallet className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold mt-2 text-emerald-500">
            <AnimatedCounter value={totalSaved} currency={currency} hidden={user?.privacyHideAmounts} />
          </p>
          <p className="text-xs text-slate-500 mt-1">{overallPct}% of combined target</p>
        </GlassCard>
        <GlassCard className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Target Amount</p>
            <Target className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-2xl font-bold mt-2">
            <AnimatedCounter value={totalTarget} currency={currency} hidden={user?.privacyHideAmounts} />
          </p>
          <p className="text-xs text-slate-500 mt-1">{goals.length} total active & completed goals</p>
        </GlassCard>
        <GlassCard className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Milestones Hit</p>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{completedCount}</p>
          <p className="text-xs text-slate-500 mt-1">Completed family dreams</p>
        </GlassCard>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500 mr-1">Quick start:</span>
        {PRESET_GOALS.map((p) => (
          <button
            key={p.name}
            onClick={() => { setForm({ ...form, name: p.name, category: p.category, color: p.color }); setShowCreate(true); }}
            className="text-xs px-3 py-1.5 rounded-full bg-slate-200/70 dark:bg-white/5 hover:bg-emerald-500/15 hover:text-emerald-500 transition font-medium"
          >
            + {p.name}
          </button>
        ))}
      </div>

      {/* Goals Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <SkeletonCard /><SkeletonCard /><SkeletonCard />
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No savings goals yet"
          description="Set targets for an emergency fund, family vacation, education, or new home."
          action={<Button icon={Plus} onClick={() => setShowCreate(true)}>Create First Goal</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {goals.map((g, i) => {
            const pct = Number(g.progressPercent ?? g.progress ?? (g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0));
            const done = g.status === 'COMPLETED' || pct >= 100;
            return (
              <motion.div key={g.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <GlassCard className={`p-6 h-full flex flex-col justify-between ${done ? 'ring-1 ring-emerald-500/40' : ''}`}>
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-lg"
                          style={{ background: g.color || '#10b981' }}
                        >
                          {done ? <Trophy className="w-5 h-5" /> : <Target className="w-5 h-5" />}
                        </div>
                        <div>
                          <h3 className="font-bold text-base leading-tight">{g.name}</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{g.category}</p>
                        </div>
                      </div>
                      <Badge variant={done ? 'emerald' : 'violet'}>{done ? 'Completed' : `${pct.toFixed(0)}%`}</Badge>
                    </div>

                    <div className="mt-5">
                      <div className="flex items-baseline justify-between mb-2">
                        <span className="text-xl font-bold">
                          {formatCurrency(g.currentAmount, currency, user?.privacyHideAmounts)}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          of {formatCurrency(g.targetAmount, currency, user?.privacyHideAmounts)}
                        </span>
                      </div>
                      <ProgressBar value={pct} color={done ? 'emerald' : 'gradient'} />
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-4 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{g.targetDate ? formatDate(g.targetDate) : 'No deadline'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 justify-end">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{formatCurrency(g.monthlyContribution || 0, currency)}/mo</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-5 pt-4 border-t border-slate-200/70 dark:border-white/10">
                    {!done ? (
                      <Button size="sm" className="flex-1" icon={Sparkles} onClick={() => setContribGoal(g)}>
                        Add Savings
                      </Button>
                    ) : (
                      <span className="flex-1 text-xs font-semibold text-emerald-500 flex items-center gap-1">
                        <Trophy className="w-4 h-4" /> Target Achieved!
                      </span>
                    )}
                    <button
                      onClick={() => handleDelete(g)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition"
                      title="Delete goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Create Goal Modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Savings Goal">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Goal Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Emergency Fund" />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option>Emergency</option><option>Travel</option><option>Vehicle</option>
              <option>Education</option><option>Home</option><option>Wedding</option><option>General</option>
            </Select>
            <Input label="Color" type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label={`Target Amount (${currency})`} type="number" required min="1" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} />
            <Input label={`Current Savings (${currency})`} type="number" min="0" value={form.currentAmount} onChange={(e) => setForm({ ...form, currentAmount: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Target Date" type="date" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
            <Input label={`Monthly Plan (${currency})`} type="number" min="0" value={form.monthlyContribution} onChange={(e) => setForm({ ...form, monthlyContribution: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button type="submit">Create Goal</Button>
          </div>
        </form>
      </Modal>

      {/* Contribute Modal */}
      <Modal open={!!contribGoal} onClose={() => setContribGoal(null)} title={`Add Savings — ${contribGoal?.name || ''}`}>
        <form onSubmit={handleContribute} className="space-y-4">
          <Input
            label={`Contribution Amount (${currency})`}
            type="number"
            required
            min="1"
            value={contribAmount}
            onChange={(e) => setContribAmount(e.target.value)}
            placeholder="5000"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setContribGoal(null)}>Cancel</Button>
            <Button type="submit" icon={Sparkles}>Contribute</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
