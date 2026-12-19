import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cx, formatCurrency } from '../../utils/format';

export function FamoraLogo({ size = 'md', showTagline = false }) {
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9';
  const text = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={cx(dim, 'relative flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-violet-600 shadow-glow-emerald')}>
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] text-white" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L4 7v6c0 5 3.4 8.6 8 9.8 4.6-1.2 8-4.8 8-9.8V7l-8-5z" />
          <path d="M9 12.5l2 2 4-4.5" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className={cx(text, 'font-extrabold tracking-tight text-slate-900 dark:text-white')}>
          FAM<span className="gradient-text">ORA</span>
        </div>
        {showTagline && (
          <div className="text-[10px] font-medium uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Smart Family Finance
          </div>
        )}
      </div>
    </div>
  );
}

export function GlassCard({ children, className = '', hover = false, ...props }) {
  return (
    <div className={cx(hover ? 'glass-card-hover' : 'glass-card', className)} {...props}>
      {children}
    </div>
  );
}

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
    const duration = 650;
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

  if (hidden) return <span className={className}>••••••</span>;
  return <span className={className}>{formatCurrency(display, currency)}</span>;
}

export const AnimatedCounter = AnimatedMoney;

export function Badge({ children, tone, variant, className = '' }) {
  const styles = {
    emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25',
    violet: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/25',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25',
    rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25',
    blue: 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/25',
    slate: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
    neutral: 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20',
  };
  const key = variant || tone || 'neutral';
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', styles[key] || styles.neutral, className)}>
      {children}
    </span>
  );
}

export function Button({ children, variant = 'primary', size = 'md', icon: Icon, loading = false, className = '', ...props }) {
  const variants = {
    primary: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-glow-emerald hover:opacity-95',
    secondary: 'bg-slate-200/80 text-slate-800 hover:bg-slate-300/80 dark:bg-white/10 dark:text-white dark:hover:bg-white/15',
    danger: 'bg-rose-500/90 text-white hover:bg-rose-600',
    ghost: 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-xl gap-1.5',
    md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
    lg: 'px-6 py-3 text-base rounded-2xl gap-2',
  };
  return (
    <button
      disabled={loading || props.disabled}
      className={cx(
        'inline-flex items-center justify-center font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      )}
      {...props}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : Icon ? (
        <Icon className="h-4 w-4 shrink-0" />
      ) : null}
      {children}
    </button>
  );
}

export function Input({ label, error, className = '', ...props }) {
  return (
    <label className="block w-full">
      {label && <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>}
      <input
        className={cx(
          'w-full rounded-xl border border-slate-200 bg-white/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-white',
          error ? 'border-rose-500' : '',
          className
        )}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-rose-500">{error}</span>}
    </label>
  );
}

export function Select({ label, error, children, className = '', ...props }) {
  return (
    <label className="block w-full">
      {label && <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</span>}
      <select
        className={cx(
          'w-full rounded-xl border border-slate-200 bg-white/80 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-[#0B142C] dark:text-white',
          error ? 'border-rose-500' : '',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <span className="mt-1 block text-xs text-rose-500">{error}</span>}
    </label>
  );
}

export function ProgressBar({ value = 0, color = 'gradient', className = '', height = 'h-2.5' }) {
  const clamped = Math.max(0, Math.min(100, Number(value || 0)));
  const fills = {
    emerald: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    violet: 'bg-gradient-to-r from-violet-500 to-purple-400',
    amber: 'bg-gradient-to-r from-amber-500 to-yellow-400',
    rose: 'bg-gradient-to-r from-rose-500 to-red-400',
    gradient: 'bg-gradient-to-r from-emerald-500 via-teal-400 to-violet-500',
  };
  const isHex = typeof color === 'string' && color.startsWith('#');
  return (
    <div className={cx('w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10', height, className)}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className={cx('h-full rounded-full', !isHex ? (fills[color] || fills.gradient) : '')}
        style={isHex ? { background: color } : undefined}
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
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2 }}
            className={cx(
              'relative z-10 w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#0B142C]',
              widths[size] || widths.md
            )}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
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

export function Skeleton({ className = '' }) {
  return <div className={cx('animate-pulse rounded-xl bg-slate-200/80 dark:bg-white/[0.06]', className)} />;
}

export function SkeletonCard({ className = '' }) {
  return (
    <div className={cx('glass-card p-5 space-y-3 animate-pulse', className)}>
      <div className="h-4 w-1/3 rounded-lg bg-slate-300/60 dark:bg-white/10" />
      <div className="h-8 w-2/3 rounded-lg bg-slate-300/60 dark:bg-white/10" />
      <div className="h-3 w-1/2 rounded-lg bg-slate-300/40 dark:bg-white/5" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-white/10 px-6 py-12 text-center">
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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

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
        <div className="flex min-h-screen items-center justify-center bg-navy-950 p-6 text-white">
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
