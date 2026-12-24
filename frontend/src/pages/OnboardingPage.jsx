import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Plus, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FamoraLogo } from '../components/ui';
import { CURRENCIES } from '../utils/format';

const STEPS = [
  'Create Family',
  'Add Members',
  'Monthly Income',
  'Monthly Budget',
  'Categories',
  'Savings Goal',
];

const EXPENSE_CATS = [
  'Groceries', 'Housing & Rent', 'Utilities', 'Food & Dining', 'Transport & Fuel',
  'Healthcare', 'Education', 'Entertainment', 'Shopping', 'Insurance', 'Travel', 'Investments & SIP',
];

export default function OnboardingPage() {
  const { family, refreshMe } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [familyName, setFamilyName] = useState(family?.name || '');
  const [currency, setCurrency] = useState(family?.currency || 'INR');
  const [members, setMembers] = useState([{ name: '', relation: 'Spouse', email: '' }]);
  const [monthlyIncome, setMonthlyIncome] = useState('150000');
  const [monthlyBudget, setMonthlyBudget] = useState('95000');
  const [selectedCats, setSelectedCats] = useState(EXPENSE_CATS.slice(0, 8));
  const [goalName, setGoalName] = useState('Emergency Fund');
  const [goalTarget, setGoalTarget] = useState('500000');

  const toggleCat = (c) => {
    setSelectedCats((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const finish = async () => {
    setSaving(true);
    try {
      await api.post('/auth/onboarding', {
        familyName,
        currency,
        monthlyIncome: Number(monthlyIncome) || 0,
        monthlyBudget: Number(monthlyBudget) || 0,
        members: members
          .filter((m) => m.name.trim())
          .map((m) => ({ displayName: m.name.trim(), relationLabel: m.relation || 'Member', email: m.email || null })),
        goals: goalName.trim() && Number(goalTarget) > 0
          ? [{ name: goalName.trim(), category: 'Emergency Fund', targetAmount: Number(goalTarget), currentAmount: 0 }]
          : [],
        step: 6,
        completed: true,
      });
      await refreshMe();
      toast.success('Your family workspace is ready!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050B1B] famora-mesh flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <FamoraLogo size="sm" showTagline />
          <span className="text-xs font-semibold text-slate-500">Step {step + 1} of {STEPS.length}</span>
        </div>

        {/* Progress Bar */}
        <div className="mb-6 grid grid-cols-6 gap-2">
          {STEPS.map((label, i) => (
            <div key={label} className="space-y-1.5">
              <div className={`h-1.5 rounded-full transition-all ${i <= step ? 'bg-gradient-to-r from-emerald-500 to-violet-500' : 'bg-slate-200 dark:bg-white/10'}`} />
              <div className={`hidden sm:block text-[10px] font-semibold truncate ${i <= step ? 'text-emerald-500' : 'text-slate-400'}`}>{label}</div>
            </div>
          ))}
        </div>

        <div className="glass-card p-6 sm:p-8 min-h-[340px] flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.2 }}
              className="flex-1"
            >
              {step === 0 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold">Confirm your family workspace</h2>
                  <p className="text-sm text-slate-500">Personalize your household name and primary currency.</p>
                  <div>
                    <label className="label-text">Family Name</label>
                    <input className="input-field" value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="The Sharma Family" />
                  </div>
                  <div>
                    <label className="label-text">Currency</label>
                    <select className="input-field" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                      {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold">Add family members</h2>
                  <p className="text-sm text-slate-500">Add household members to track individual spending (optional).</p>
                  <div className="space-y-2.5">
                    {members.map((m, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2">
                        <input className="input-field col-span-5" placeholder="Name" value={m.name} onChange={(e) => {
                          const next = [...members]; next[idx].name = e.target.value; setMembers(next);
                        }} />
                        <input className="input-field col-span-4" placeholder="Relation" value={m.relation} onChange={(e) => {
                          const next = [...members]; next[idx].relation = e.target.value; setMembers(next);
                        }} />
                        <button type="button" onClick={() => setMembers(members.filter((_, i) => i !== idx))} className="col-span-3 btn-secondary text-rose-500">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => setMembers([...members, { name: '', relation: 'Child', email: '' }])} className="btn-secondary text-xs">
                    <Plus className="h-4 w-4" /> Add Another Member
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold">Set monthly household income</h2>
                  <p className="text-sm text-slate-500">Combined income helps FAMORA calculate savings rate and health score.</p>
                  <div>
                    <label className="label-text">Estimated Monthly Income ({currency})</label>
                    <input type="number" className="input-field text-xl font-bold" value={monthlyIncome} onChange={(e) => setMonthlyIncome(e.target.value)} />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold">Set your monthly budget</h2>
                  <p className="text-sm text-slate-500">We’ll alert you before you cross 80% utilization.</p>
                  <div>
                    <label className="label-text">Monthly Budget Limit ({currency})</label>
                    <input type="number" className="input-field text-xl font-bold" value={monthlyBudget} onChange={(e) => setMonthlyBudget(e.target.value)} />
                  </div>
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs text-emerald-600 dark:text-emerald-300">
                    Recommended (65% of income): <strong>{Math.round(Number(monthlyIncome || 0) * 0.65).toLocaleString('en-IN')} {currency}</strong>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold">Select expense categories</h2>
                  <p className="text-sm text-slate-500">Choose the categories your household spends on most.</p>
                  <div className="flex flex-wrap gap-2">
                    {EXPENSE_CATS.map((c) => {
                      const active = selectedCats.includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => toggleCat(c)}
                          className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                            active ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'border-slate-200 dark:border-white/10 text-slate-500'
                          }`}
                        >
                          {active && <Check className="inline h-3 w-3 mr-1" />}{c}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-4">
                  <h2 className="text-2xl font-extrabold">Set your first savings goal</h2>
                  <p className="text-sm text-slate-500">Great families start with an Emergency Fund.</p>
                  <div>
                    <label className="label-text">Goal Name</label>
                    <input className="input-field" value={goalName} onChange={(e) => setGoalName(e.target.value)} />
                  </div>
                  <div>
                    <label className="label-text">Target Amount ({currency})</label>
                    <input type="number" className="input-field text-xl font-bold" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between pt-4 border-t border-slate-200 dark:border-white/10">
            <button type="button" disabled={step === 0} onClick={() => setStep((s) => s - 1)} className="btn-secondary disabled:opacity-30">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="btn-primary">
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" disabled={saving} onClick={finish} className="btn-primary">
                <Sparkles className="h-4 w-4" /> {saving ? 'Launching...' : 'Launch FAMORA Dashboard'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
