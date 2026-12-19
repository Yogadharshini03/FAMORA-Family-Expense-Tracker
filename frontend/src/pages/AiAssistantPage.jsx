import React, { useEffect, useState } from 'react';
import { AlertTriangle, Bot, Lightbulb, Loader2, Send, Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Badge, GlassCard, PageHeader } from '../components/ui';
import { formatCurrency } from '../utils/format';

export default function AiAssistantPage() {
  const { currency } = useAuth();
  const [insights, setInsights] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hi! I’m **FAMORA AI**, your family financial copilot. Ask me anything about your spending patterns, budgets, savings forecast, loans, or unusual transactions.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get('/ai/insights').then(setInsights).catch(() => {});
  }, []);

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
      setMessages((prev) => [...prev, { role: 'assistant', text: `Sorry, I couldn’t analyze that right now: ${err.message}` }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="AI Financial Assistant"
        subtitle="Personalized insights grounded exclusively in your authenticated family’s financial data."
        actions={
          insights && (
            <Badge tone={insights.mode === 'LIVE_AI' ? 'emerald' : 'violet'}>
              <Sparkles className="h-3 w-3" />
              {insights.mode === 'LIVE_AI' ? `Live AI · ${insights.model}` : 'Smart Local Engine'}
            </Badge>
          )
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Chat Column */}
        <GlassCard className="xl:col-span-2 flex flex-col h-[600px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white'
                      : 'bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-white/[0.07]'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-violet-400">
                      <Bot className="h-3.5 w-3.5" /> FAMORA AI
                    </div>
                  )}
                  {m.text.replace(/\*\*/g, '')}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-400 px-2">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-500" /> Analyzing your family data...
              </div>
            )}
          </div>

          {/* Suggested Prompts */}
          {insights?.suggestedPrompts?.length > 0 && (
            <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
              {insights.suggestedPrompts.map((p) => (
                <button
                  key={p}
                  onClick={() => ask(p)}
                  className="shrink-0 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1.5 text-[11px] font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-500/20 transition"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => { e.preventDefault(); ask(); }}
            className="border-t border-slate-200 dark:border-white/[0.07] p-3 flex gap-2"
          >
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
          <GlassCard className="p-5">
            <div className="flex items-center gap-2 text-sm font-bold mb-3">
              <TrendingUp className="h-4 w-4 text-emerald-500" /> Next Month Forecast
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Predicted Expenses</span>
                <span className="font-bold text-rose-400">{formatCurrency(insights?.predictedNextMonthExpense, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Projected Savings</span>
                <span className="font-bold text-emerald-400">{formatCurrency(insights?.projectedNextMonthSavings, currency)}</span>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-center gap-2 text-sm font-bold mb-3">
              <Lightbulb className="h-4 w-4 text-amber-400" /> Saving Opportunities
            </div>
            <div className="space-y-3">
              {(insights?.opportunities || []).map((o, i) => (
                <div key={i} className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3">
                  <div className="text-xs font-bold text-emerald-500">{o.title}</div>
                  <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">{o.description}</p>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-center gap-2 text-sm font-bold mb-3">
              <AlertTriangle className="h-4 w-4 text-rose-400" /> Smart Alerts
            </div>
            <div className="space-y-2.5">
              {(insights?.alerts || []).length === 0 ? (
                <p className="text-xs text-slate-500">No unusual activity or overspending detected.</p>
              ) : (
                insights.alerts.map((a, i) => (
                  <div key={i} className="rounded-xl bg-rose-500/10 border border-rose-500/20 p-3">
                    <div className="text-xs font-bold text-rose-400">{a.title}</div>
                    <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">{a.description}</p>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
