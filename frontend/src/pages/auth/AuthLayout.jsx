import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bot, ShieldCheck, TrendingUp, Users } from 'lucide-react';
import { FamoraLogo } from '../../components/ui';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-[#F6F8FC] dark:bg-[#050A18] famora-mesh grid lg:grid-cols-2">
      {/* Left Premium Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden border-r border-slate-200/70 dark:border-white/[0.06] bg-gradient-to-br from-[#071128] via-[#091735] to-[#0E1335] text-white">
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />

        <Link to="/" className="relative z-10 w-fit">
          <FamoraLogo size="lg" showTagline />
        </Link>

        <div className="relative z-10 max-w-lg my-auto">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300 mb-5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Smart Family Finance Platform
          </div>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight">
            One Family. One Budget.{' '}
            <span className="gradient-text">Complete Financial Control.</span>
          </h1>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed">
            Bring every household member, budget, bill, EMI, and savings goal into one beautifully structured financial workspace powered by real-time analytics.
          </p>

          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="mt-10 rounded-2xl border border-white/15 bg-white/[0.06] p-5 backdrop-blur-xl shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Live Capabilities</div>
                <div className="mt-1 text-lg font-extrabold text-white">Real-Time Family Ledger</div>
              </div>
              <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                JWT Secured
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 text-xs font-medium text-slate-200">
              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-400 shrink-0" /> Budgets
              </div>
              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 flex items-center gap-2">
                <Users className="h-4 w-4 text-violet-400 shrink-0" /> Family
              </div>
              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 flex items-center gap-2">
                <Bot className="h-4 w-4 text-teal-400 shrink-0" /> AI Copilot
              </div>
            </div>
          </motion.div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          Protected by Spring Security, BCrypt hashing &amp; family-isolated sessions
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden mb-8 flex justify-center">
            <Link to="/"><FamoraLogo size="md" showTagline /></Link>
          </div>
          <div className="glass-card p-7 sm:p-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{title}</h2>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">{footer}</div>}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
