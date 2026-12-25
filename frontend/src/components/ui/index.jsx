import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  PartyPopper,
  Repeat,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { cx, formatCurrency, formatDate } from '../../utils/format';

/* -------------------------------------------------------------------------- */
/*                                 BRAND LOGO                                 */
/* -------------------------------------------------------------------------- */
export function FamoraLogo({ size = 'md', showTagline = false, collapsed = false }) {
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const text = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={cx(
          dim,
          'relative flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-violet-600 shadow-[0_8px_22px_-6px_rgba(16,185,129,0.55)] ring-1 ring-white/20'
        )}
      >
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] text-white" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2.5L4.5 6.8v5.9c0 4.6 3.1 8 7.5 9.1 4.4-1.1 7.5-4.5 7.5-9.1V6.8L12 2.5z" />
          <path d="M8.8 12.2l2.2 2.2 4.4-4.5" />
        </svg>
      </div>
      {!collapsed && (
        <div className="leading-none">
          <div className={cx(text, 'font-extrabold tracking-tight text-slate-900 dark:text-white')}>
            FAM<span className="gradient-text">ORA</span>
          </div>
          {showTagline && (
            <div className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Family Finance OS
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                               CORE SURFACES                                */
/* -------------------------------------------------------------------------- */
export function GlassCard({ children, className = '', hover = false, ...props }) {
  return (
    <div className={cx(hover ? 'glass-card-hover' : 'glass-card', className)} {...props}>
      {children}
    </div>
  );
}

export function ChartCard({ title, subtitle, action, children, className = '' }) {
  return (
    <GlassCard className={cx('p-5 sm:p-6 flex flex-col', className)}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </GlassCard>
  );
}

/* -------------------------------------------------------------------------- */
/*                           ANIMATED MONEY COUNTER                           */
/* -------------------------------------------------------------------------- */
export function AnimatedMoney({ value, currency = 'INR', hidden = false, className = '' }) {
  const [display, setDisplay] = React.useState(0);
  const target = Number(value ?? 0);

  React.useEffect(() => {
    const start = display;
    const diff = target - start;
    if (Math.abs(diff) < 1) {
      setDisplay(target);
      return;
    }
    const duration = 600;
    const startTime = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + diff * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  if (hidden) return <span className={cx('tabular-nums tracking-widest', className)}>••••••</span>;
  return <span className={cx('tabular-nums', className)}>{formatCurrency(display, currency)}</span>;
}

export const AnimatedCounter = AnimatedMoney;

/* -------------------------------------------------------------------------- */
/*                         HERO BALANCE & KPI WIDGETS                         */
/* -------------------------------------------------------------------------- */
export function BalanceCard({
  familyName = 'My Family',
  balance = 0,
  netWorth = 0,
  availableBalance = 0,
  savingsRate = 0,
  currency = 'INR',
  hidden = false,
  actions,
}) {
  return (
    <div className="hero-balance-card p-6 sm:p-7">
      {/* Subtle Apple-Wallet-style ambient light orbs */}
      <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:20px_20px] opacity-40" />

      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-emerald-300 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {familyName} · Total Family Balance
          </div>
          <div className="mt-4 text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-none">
            <AnimatedMoney value={balance} currency={currency} hidden={hidden} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 py-1.5">
              Net Worth
              <strong className="text-white tabular-nums">
                {hidden ? '••••' : formatCurrency(netWorth, currency)}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 py-1.5">
              Available This Month
              <strong className="text-emerald-300 tabular-nums">
                {hidden ? '••••' : formatCurrency(availableBalance, currency)}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-1.5 text-emerald-300 font-semibold">
              Savings Rate {savingsRate ?? 0}%
            </span>
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}

export function StatCard({ label, value, currency = 'INR', hidden = false, icon: Icon, tone = 'emerald', subtitle, trend }) {
  const tones = {
    emerald: 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 ring-emerald-500/20',
    rose: 'bg-rose-500/15 text-rose-500 dark:text-rose-400 ring-rose-500/20',
    violet: 'bg-violet-500/15 text-violet-500 dark:text-violet-400 ring-violet-500/20',
    amber: 'bg-amber-500/15 text-amber-500 dark:text-amber-400 ring-amber-500/20',
    blue: 'bg-blue-500/15 text-blue-500 dark:text-blue-400 ring-blue-500/20',
  };
  return (
    <GlassCard hover className="p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
        {Icon && (
          <div className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1', tones[tone] || tones.emerald)}>
            <Icon className="h-[18px] w-[18px]" />
          </div>
        )}
      </div>
      <div className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        <AnimatedMoney value={value} currency={currency} hidden={hidden} />
      </div>
      {(subtitle || trend) && (
        <div className="mt-2 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span className="truncate">{subtitle}</span>
          {trend && <span className="shrink-0 font-semibold text-emerald-500">{trend}</span>}
        </div>
      )}
    </GlassCard>
  );
}

export function FinancialHealthCard({ score = 0, label = 'Fair', budgetUtilization = 0, savingsRate = 0 }) {
  const safe = Math.max(0, Math.min(100, Number(score || 0)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (safe / 100) * circumference;
  const strokeColor = safe >= 80 ? '#10b981' : safe >= 65 ? '#14b8a6' : safe >= 45 ? '#f59e0b' : '#ef4444';

  return (
    <GlassCard hover className="p-5 flex items-center gap-5">
      <div className="relative h-24 w-24 shrink-0">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 96 96">
          <circle cx="48" cy="48" r={radius} fill="none" stroke="currentColor" strokeWidth="8" className="text-slate-200 dark:text-white/[0.08]" />
          <motion.circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">{safe}</span>
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">/ 100</span>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Financial Health</div>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-lg font-extrabold text-slate-900 dark:text-white">{label}</span>
          <Badge tone={safe >= 65 ? 'emerald' : safe >= 45 ? 'amber' : 'rose'}>{label}</Badge>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-lg bg-slate-100/80 dark:bg-white/[0.04] px-2.5 py-1.5">
            <div className="text-slate-400">Budget Used</div>
            <div className="font-bold tabular-nums">{budgetUtilization}%</div>
          </div>
          <div className="rounded-lg bg-slate-100/80 dark:bg-white/[0.04] px-2.5 py-1.5">
            <div className="text-slate-400">Savings Rate</div>
            <div className="font-bold text-emerald-500 tabular-nums">{savingsRate}%</div>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

/* -------------------------------------------------------------------------- */
/*                       DOMAIN-SPECIFIC FINTECH CARDS                        */
/* -------------------------------------------------------------------------- */
export function TransactionItem({ tx, currency = 'INR', hidden = false, onClick }) {
  const isIncome = tx.type === 'INCOME';
  return (
    <div
      onClick={onClick}
      className={cx(
        'flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-100/80 dark:hover:bg-white/[0.04]',
        onClick && 'cursor-pointer'
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={cx(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            isIncome ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300'
          )}
        >
          {isIncome ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">{tx.title}</span>
            {tx.isRecurring && <Repeat className="h-3 w-3 shrink-0 text-violet-400" />}
            {tx.isFlaggedUnusual && <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />}
          </div>
          <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
            {tx.categoryName || 'General'} · {tx.familyMemberName || tx.memberName || 'Family'}
          </div>
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className={cx('text-sm font-bold tabular-nums', isIncome ? 'text-emerald-500' : 'text-slate-900 dark:text-slate-100')}>
          {hidden ? '••••' : `${isIncome ? '+' : '-'}${formatCurrency(tx.amount, currency)}`}
        </div>
        <div className="text-[10px] text-slate-400">{formatDate(tx.transactionDate)}</div>
      </div>
    </div>
  );
}

export function BudgetProgressCard({ budget, currency = 'INR', hidden = false, onDelete }) {
  const spent = budget.spent ?? budget.spentAmount ?? 0;
  const remaining = budget.remaining ?? budget.remainingAmount ?? 0;
  const util = Number(budget.utilization ?? budget.utilizationPercent ?? 0);
  const status = budget.status || (util >= 100 ? 'EXCEEDED' : util >= 80 ? 'WARNING' : 'ON_TRACK');
  const barColor = status === 'EXCEEDED' ? '#ef4444' : status === 'WARNING' ? '#f59e0b' : (budget.color || budget.categoryColor || '#10b981');

  return (
    <GlassCard hover className="p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">{budget.name}</h4>
            <p className="text-[11px] text-slate-500">{budget.categoryName || 'Overall Family'} · {budget.periodType || 'MONTHLY'}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Badge tone={status === 'EXCEEDED' ? 'rose' : status === 'WARNING' ? 'amber' : 'emerald'}>
              {status.replace('_', ' ')}
            </Badge>
            {onDelete && (
              <button onClick={onDelete} className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 transition">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-xl font-extrabold tabular-nums">{hidden ? '••••' : formatCurrency(spent, currency)}</span>
          <span className="text-[11px] text-slate-400 tabular-nums">of {hidden ? '••••' : formatCurrency(budget.amountLimit, currency)}</span>
        </div>
        <div className="mt-2.5 h-2 rounded-full bg-slate-200/80 dark:bg-white/[0.08] overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, util)}%` }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ backgroundColor: barColor }}
          />
        </div>
      </div>
      <div className="mt-3.5 flex justify-between border-t border-slate-200/60 dark:border-white/[0.06] pt-2.5 text-[11px]">
        <span className="text-slate-500 tabular-nums">{util}% used</span>
        <span className={cx('font-semibold tabular-nums', Number(remaining) < 0 ? 'text-rose-500' : 'text-emerald-500')}>
          {hidden ? '••••' : Number(remaining) < 0 ? `${formatCurrency(Math.abs(remaining), currency)} over` : `${formatCurrency(remaining, currency)} left`}
        </span>
      </div>
    </GlassCard>
  );
}

export function SavingsGoalCard({ goal, currency = 'INR', hidden = false, onContribute, onDelete }) {
  const pct = Number(goal.progress ?? goal.progressPercent ?? 0);
  const done = goal.status === 'COMPLETED' || pct >= 100;
  return (
    <GlassCard hover className="p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: goal.color || '#10b981' }}
            >
              {done ? <PartyPopper className="h-5 w-5" /> : <Target className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">{goal.name}</h4>
              <p className="text-[11px] text-slate-500">{goal.category || 'Savings'}</p>
            </div>
          </div>
          {onDelete && (
            <button onClick={onDelete} className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="mt-4 flex items-baseline justify-between">
          <span className="text-lg font-extrabold tabular-nums">{hidden ? '••••' : formatCurrency(goal.currentAmount, currency)}</span>
          <Badge tone={done ? 'emerald' : 'violet'}>{pct}%</Badge>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-200/80 dark:bg-white/[0.08] overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, pct)}%` }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="h-full rounded-full"
            style={{ backgroundColor: goal.color || '#10b981' }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-slate-500 tabular-nums">
          <span>Target: {hidden ? '••••' : formatCurrency(goal.targetAmount, currency)}</span>
          {goal.targetDate && <span>By {formatDate(goal.targetDate)}</span>}
        </div>
      </div>
      {onContribute && (
        <Button variant="secondary" size="sm" onClick={onContribute} className="mt-4 w-full">
          + Add Contribution
        </Button>
      )}
    </GlassCard>
  );
}

/* -------------------------------------------------------------------------- */
/*                            PRIMITIVES & HELPERS                            */
/* -------------------------------------------------------------------------- */
export function Badge({ children, tone, variant, className = '' }) {
  const key = tone || variant || 'neutral';
  const styles = {
    emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
    violet: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/25',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25',
    rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25',
    blue: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/25',
    neutral: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
  };
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap', styles[key] || styles.neutral, className)}>
      {children}
    </span>
  );
}

export function Button({ children, variant = 'primary', size = 'md', icon: Icon, loading = false, className = '', ...props }) {
  const variants = {
    primary: 'btn-primary',
    purple: 'btn-purple',
    secondary: 'btn-secondary',
    danger: 'inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-500 transition hover:bg-rose-500/20 active:scale-[0.98] disabled:opacity-50',
    ghost: 'inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06]',
  };
  const sizes = {
    sm: '!px-3 !py-1.5 !text-xs',
    md: '',
    lg: '!px-6 !py-3 !text-base',
  };
  return (
    <button
      className={cx(variants[variant] || variants.primary, sizes[size] || '', className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {Icon && <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />}
      {children}
    </button>
  );
}

export function Input({ label, error, className = '', ...props }) {
  return (
    <div className="w-full">
      {label && <label className="label-text">{label}</label>}
      <input className={cx('input-field', error && 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/15', className)} {...props} />
      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export function Select({ label, error, children, className = '', ...props }) {
  return (
    <div className="w-full">
      {label && <label className="label-text">{label}</label>}
      <select className={cx('input-field', error && 'border-rose-500 focus:border-rose-500', className)} {...props}>
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
    </div>
  );
}

export function ProgressBar({ value = 0, color = 'gradient', className = '', height = 'h-2' }) {
  const pct = Math.max(0, Math.min(100, Number(value || 0)));
  const isHex = color && color.startsWith('#');
  return (
    <div className={cx('w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/[0.08]', height, className)}>
      <div
        className={cx('h-full rounded-full transition-all duration-700', !isHex && 'bg-gradient-to-r from-emerald-500 to-teal-400')}
        style={{ width: `${pct}%`, ...(isHex ? { backgroundColor: color } : {}) }}
      />
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, size = 'md' }) {
  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            className={cx(
              'relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#0A1329]',
              widths[size] || widths.md
            )}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{title}</h3>
                {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Are you sure?', message, confirmLabel = 'Delete', loading = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose} disabled={loading}>Cancel</Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={cx('animate-pulse rounded-xl bg-slate-200/80 dark:bg-white/[0.06]', className)} />;
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={cx('glass-card p-5 space-y-3', className)}>
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

export const LoadingSkeleton = SkeletonCard;

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-white/10">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h4 className="text-base font-bold text-slate-800 dark:text-white">{title}</h4>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export const SectionHeader = PageHeader;

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#050A18] p-6 text-white">
          <div className="glass-card max-w-md p-8 text-center">
            <h2 className="text-xl font-bold text-emerald-400">Something went wrong</h2>
            <p className="mt-2 text-sm text-slate-300">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <button onClick={() => window.location.reload()} className="btn-primary mt-6">
              Reload FAMORA
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
