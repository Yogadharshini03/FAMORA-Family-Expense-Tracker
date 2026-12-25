import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Bot, Lightbulb, Send, Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, ChartCard, GlassCard, PageHeader } from '../components/ui';
import { formatCurrency } from '../utils/format';

export default function AiAssistantPage() {
  const { currency } = useAuth();
  const [insights, setInsights] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I’m FAMORA AI, your private family financial companion. Ask me anything about your spending patterns, budgets, savings forecast, loans, or unusual transactions.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    api.get('/ai/insights').then(setInsights).catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const ask = async (promptText) => {
    const q = (promptText ?? input).trim();
    if (!q || sending) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');
    setSending(true);
    try {
      const res = await api.post('/ai/chat', { question: q });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer, note: res.note }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Unable to analyze right now: ${err.message}` }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Financial Assistant"
        subtitle="Real-time insights grounded exclusively in your authenticated family’s financial data."
        actions={
          insights && (
            <Badge tone={insights.mode === 'LIVE_AI' || insights.mode === 'OPENAI' ? 'emerald' : 'violet'}>
              <Sparkles className="h-3 w-3" />
              {insights.mode === 'LIVE_AI' || insights.mode === 'OPENAI' ? 'Live AI Model' : 'Smart Local Engine'}
            </Badge>
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Chat Interface */}
        <GlassCard className="xl:col-span-2 flex flex-col h-[620px] overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-200/70 px-5 py-3.5 dark:border-white/[0.06]">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-emerald-500 text-white shadow-sm">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold">FAMORA Copilot</div>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Connected to live family ledger
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed shadow-sm ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-br-sm'
                      : 'border border-slate-200/70 bg-slate-100/90 text-slate-800 rounded-bl-sm dark:border-white/[0.07] dark:bg-white/[0.05] dark:text-slate-100'
                  }`}
                >
                  {m.text.replace(/\*\*/g, '')}
                </div>
              </motion.div>
            ))}
            {sending && (
              <div className="flex items-center gap-1.5 px-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce" />
                <span className="h-2 w-2 rounded-full bg-teal-400 animate-bounce [animation-delay:120ms]" />
                <span className="h-2 w-2 rounded-full bg-violet-400 animate-bounce [animation-delay:240ms]" />
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Prompt Suggestions */}
          {insights?.suggestedPrompts?.length > 0 && (
            <div className="px-4 pb-2.5 flex gap-2 overflow-x-auto">
              {insights.suggestedPrompts.map((p) => (
                <button
                  key={p}
                  onClick={() => ask(p)}
                  className="shrink-0 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1.5 text-[11px] font-semibold text-violet-600 transition hover:bg-violet-500/20 dark:text-violet-300"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="border-t border-slate-200/70 p-3 flex gap-2 dark:border-white/[0.06]">
            <input
              className="input-field flex-1"
              placeholder="Ask about spending, savings forecast, budget tips..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" disabled={sending || !input.trim()} className="btn-purple px-5">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </GlassCard>

        {/* Insights Sidebar */}
        <div className="space-y-5">
          <ChartCard title="Next Month Forecast" subtitle="Projected from recent spending" action={<TrendingUp className="h-4 w-4 text-emerald-500" />}>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-rose-500/[0.08] px-3.5 py-2.5">
                <span className="text-xs text-slate-600 dark:text-slate-300">Predicted Expenses</span>
                <span className="font-bold tabular-nums text-rose-500">{formatCurrency(insights?.predictedNextMonthExpense, currency)}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-emerald-500/[0.08] px-3.5 py-2.5">
                <span className="text-xs text-slate-600 dark:text-slate-300">Projected Savings</span>
                <span className="font-bold tabular-nums text-emerald-500">{formatCurrency(insights?.projectedNextMonthSavings, currency)}</span>
              </div>
            </div>
          </ChartCard>

          <ChartCard title="Saving Opportunities" action={<Lightbulb className="h-4 w-4 text-amber-400" />}>
            <div className="space-y-2.5">
              {(insights?.opportunities || []).map((o, i) => (
                <div key={i} className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] p-3">
                  <div className="text-xs font-bold text-emerald-500">{o.title}</div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">{o.description}</p>
                </div>
              ))}
              {!(insights?.opportunities || []).length && (
                <p className="text-xs text-slate-400">Add more transactions to unlock personalized savings tips.</p>
              )}
            </div>
          </ChartCard>

          <ChartCard title="Smart Alerts" action={<AlertTriangle className="h-4 w-4 text-rose-400" />}>
            <div className="space-y-2.5">
              {(insights?.alerts || []).length === 0 ? (
                <p className="text-xs text-slate-400">No unusual activity or overspending detected.</p>
              ) : (
                insights.alerts.map((a, i) => (
                  <div key={i} className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] p-3">
                    <div className="text-xs font-bold text-rose-400">{a.title}</div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">{a.description}</p>
                  </div>
                ))
              )}
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
