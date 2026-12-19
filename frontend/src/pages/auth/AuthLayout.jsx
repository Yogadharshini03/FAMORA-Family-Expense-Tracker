import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bot, ShieldCheck, TrendingUp, Users } from 'lucide-react';
import { FamoraLogo } from '../../components/ui';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#050B1B] famora-mesh grid lg:grid-cols-2">
      {/* Left Animated Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 relative overflow-hidden border-r border-white/[0.06]">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl animate-pulse-slow" />

        <Link to="/" className="relative z-10 w-fit">
          <FamoraLogo size="lg" showTagline />
        </Link>

        <div className="relative z-10 max-w-lg my-auto">
          <h1 className="text-4xl font-extrabold leading-tight text-slate-900 dark:text-white">
            One Family. One Budget.{' '}
            <span className="gradient-text">Complete Financial Control.</span>
          </h1>
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Track shared household expenses, automate smart budget warnings, manage EMIs &amp; bills, and unlock AI-powered saving recommendations in real time.
          </p>

          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="mt-10 glass-card p-5 border border-emerald-500/20"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Live Preview</div>
                <div className="text-xl font-extrabold text-slate-900 dark:text-white">₹1,85,000 / mo</div>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400">
                +24% Saved
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-100 dark:bg-white/[0.04] p-2.5 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-400" /> Budgets
              </div>
              <div className="rounded-xl bg-slate-100 dark:bg-white/[0.04] p-2.5 flex items-center gap-2">
                <Users className="h-4 w-4 text-violet-400" /> Family
              </div>
              <div className="rounded-xl bg-slate-100 dark:bg-white/[0.04] p-2.5 flex items-center gap-2">
                <Bot className="h-4 w-4 text-teal-400" /> AI Advice
              </div>
            </div>
          </motion.div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          Protected by Spring Security, BCrypt hashing &amp; isolated JWT sessions
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="lg:hidden mb-8 flex justify-center">
            <Link to="/"><FamoraLogo size="md" showTagline /></Link>
          </div>
          <div className="glass-card p-7 sm:p-8">
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">{title}</h2>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">{footer}</div>}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
