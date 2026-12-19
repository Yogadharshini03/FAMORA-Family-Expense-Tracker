import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  Check,
  CreditCard,
  Lock,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Sun,
  Moon,
} from 'lucide-react';
import { FamoraLogo } from '../components/ui';
import { useTheme } from '../context/ThemeContext';

const FEATURES = [
  { icon: TrendingUp, title: 'Smart Family Dashboard', desc: 'Live balance, income vs expense charts, health score, and category breakdown.' },
  { icon: Users, title: 'Family Collaboration', desc: 'Invite members, assign Admin/Member roles, and track shared household expenses.' },
  { icon: Bot, title: 'AI Financial Assistant', desc: 'Ask questions about your spending, detect anomalies, and predict next month’s budget.' },
  { icon: PiggyBank, title: 'Smart Budget Alerts', desc: 'Category-wise monthly budgets with automatic warnings before you overspend.' },
  { icon: Target, title: 'Savings Goals & Milestones', desc: 'Plan emergency funds, vacations, and education with visual completion tracking.' },
  { icon: CreditCard, title: 'Loans, EMIs & Bills', desc: 'EMI calculator, due-date calendar, recurring bill reminders, and OTT tracker.' },
];

const STEPS = [
  { num: '01', title: 'Create Your Family', desc: 'Set up your household workspace in under 60 seconds with INR or multi-currency.' },
  { num: '02', title: 'Invite & Set Budgets', desc: 'Add family members, configure monthly income, budgets, and savings goals.' },
  { num: '03', title: 'Track & Grow Wealth', desc: 'Log expenses, upload receipts, and let FAMORA AI surface smart saving moves.' },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050B1B] famora-mesh text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#050B1B]/75">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <FamoraLogo size="sm" showTagline />
          <div className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-emerald-500 transition">Features</a>
            <a href="#how" className="hover:text-emerald-500 transition">How It Works</a>
            <a href="#security" className="hover:text-emerald-500 transition">Security</a>
            <a href="#pricing" className="hover:text-emerald-500 transition">Pricing</a>
          </div>
          <div className="flex items-center gap-2.5">
            <button onClick={toggleTheme} className="rounded-xl border border-slate-200 p-2 dark:border-white/10">
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/login" className="btn-secondary text-xs sm:text-sm py-2">Sign In</Link>
            <Link to="/register" className="btn-primary text-xs sm:text-sm py-2">Get Started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              Next-Gen AI Family Finance Platform
            </div>
            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.08] tracking-tight">
              One Family. One Budget.{' '}
              <span className="gradient-text">Complete Financial Control.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base sm:text-lg text-slate-600 dark:text-slate-300">
              FAMORA brings your entire household’s income, expenses, budgets, loans, EMIs, bills, and savings goals into one intelligent, bank-grade workspace powered by AI insights.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/register" className="btn-primary px-6 py-3 text-base">
                Start Free Family Workspace <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3 text-base">
                Try Live Demo Account
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-500" /> JWT Secured &amp; Isolated</span>
              <span className="inline-flex items-center gap-1.5"><Lock className="h-4 w-4 text-violet-400" /> Family-Level Privacy</span>
              <span className="inline-flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-teal-400" /> Built-in AI Insights</span>
            </div>
          </motion.div>

          {/* Animated Dashboard Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative"
          >
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-emerald-500/20 via-teal-500/10 to-violet-600/25 blur-3xl" />
            <div className="relative glass-card p-6 border border-white/15">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <div className="text-xs font-semibold text-slate-400">The Sharma Family</div>
                  <div className="text-2xl font-extrabold text-slate-900 dark:text-white">₹13,70,000</div>
                  <div className="text-[11px] font-medium text-emerald-500">↑ 18.4% net worth growth</div>
                </div>
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-center">
                  <div className="text-[10px] font-bold uppercase text-emerald-400">Health</div>
                  <div className="text-lg font-extrabold text-emerald-400">84</div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-5">
                {[
                  { label: 'Income', val: '₹1,85,000', color: 'text-emerald-400' },
                  { label: 'Expenses', val: '₹94,200', color: 'text-rose-400' },
                  { label: 'Savings', val: '₹90,800', color: 'text-violet-400' },
                ].map((k) => (
                  <div key={k.label} className="rounded-xl bg-slate-100/80 dark:bg-white/[0.04] p-3">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{k.label}</div>
                    <div className={`mt-1 text-sm font-bold ${k.color}`}>{k.val}</div>
                  </div>
                ))}
              </div>
              {/* Fake spark bars */}
              <div className="flex items-end gap-2 h-24 mb-4 px-1">
                {[55, 72, 60, 88, 76, 95, 68, 84, 92, 74, 86, 100].map((h, idx) => (
                  <div key={idx} className="flex-1 rounded-t-md bg-gradient-to-t from-emerald-500/40 to-emerald-400/90" style={{ height: `${h}%` }} />
                ))}
              </div>
              <div className="flex items-center justify-between rounded-xl border border-violet-500/25 bg-violet-500/10 px-4 py-2.5 text-xs">
                <span className="flex items-center gap-2 font-medium text-violet-600 dark:text-violet-200">
                  <Bot className="h-4 w-4" /> AI Tip: Cut dining by 10% to save ₹1,450/mo
                </span>
                <span className="text-emerald-400 font-bold">Live</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="text-xs font-bold uppercase tracking-widest text-emerald-500">Everything Your Household Needs</div>
          <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold">Built like a modern fintech SaaS</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass-card-hover p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-violet-500/20 text-emerald-400">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="text-center mb-12">
          <div className="text-xs font-bold uppercase tracking-widest text-violet-400">Simple Onboarding</div>
          <h2 className="mt-2 text-3xl font-extrabold">How FAMORA Works</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.num} className="glass-card p-6">
              <div className="text-3xl font-extrabold gradient-text">{s.num}</div>
              <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Security & Pricing */}
      <section id="security" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="glass-card p-8 lg:p-10 grid gap-8 lg:grid-cols-2 items-center border border-emerald-500/20">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-500">
              <ShieldCheck className="h-4 w-4" /> Security First
            </div>
            <h2 className="mt-2 text-3xl font-extrabold">Your family’s data stays strictly yours.</h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              Every API call is verified via Spring Security + signed JWT tokens. Family IDs are always resolved server-side from your authenticated identity—never trusted from client input.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            {['BCrypt password hashing', 'Role-based access control', 'Family-level DB isolation', 'Secure receipt validation'].map((item) => (
              <div key={item} className="flex items-center gap-2.5 rounded-xl bg-slate-100 dark:bg-white/[0.04] p-3.5 font-medium">
                <Check className="h-4 w-4 text-emerald-500 shrink-0" /> {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold">Simple, Transparent Plans</h2>
          <p className="mt-2 text-sm text-slate-500">Start free with your entire household today.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { name: 'Starter Family', price: '₹0', desc: 'Up to 4 members, budgets, transactions, and savings goals.', cta: 'Start Free', highlight: false },
            { name: 'FAMORA Pro', price: '₹299/mo', desc: 'Unlimited members, AI insights, receipt storage, loans & PDF/CSV reports.', cta: 'Launch Pro Workspace', highlight: true },
            { name: 'Multi-Household', price: '₹599/mo', desc: 'Shared family properties, priority AI analysis, and audit exports.', cta: 'Contact Sales', highlight: false },
          ].map((p) => (
            <div key={p.name} className={`glass-card p-7 flex flex-col ${p.highlight ? 'border-emerald-500/40 ring-1 ring-emerald-500/30' : ''}`}>
              <div className="text-sm font-bold text-emerald-500">{p.name}</div>
              <div className="mt-2 text-4xl font-extrabold">{p.price}</div>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 flex-1">{p.desc}</p>
              <Link to="/register" className={p.highlight ? 'btn-primary mt-6 w-full' : 'btn-secondary mt-6 w-full'}>
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-white/[0.06] py-10 mt-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <FamoraLogo size="sm" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            © 2026 FAMORA — One Family. One Budget. Complete Financial Control.
          </p>
        </div>
      </footer>
    </div>
  );
}
