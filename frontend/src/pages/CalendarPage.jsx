import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';
import { GlassCard, Badge } from '../components/ui';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function CalendarPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [events, setEvents] = useState([]);
  const [selectedDay, setSelectedDay] = useState(now.getDate());

  useEffect(() => {
    api.calendar.events(year, month)
      .then((res) => setEvents(Array.isArray(res) ? res : []))
      .catch((e) => toast.error(e.message));
  }, [year, month]);

  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  const shiftMonth = (delta) => {
    let m = month + delta;
    let y = year;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    setMonth(m);
    setYear(y);
    setSelectedDay(1);
  };

  const eventsByDay = {};
  events.forEach((ev) => {
    const d = Number((ev.date || '').split('-')[2]);
    if (!Number.isNaN(d)) {
      if (!eventsByDay[d]) eventsByDay[d] = [];
      eventsByDay[d].push(ev);
    }
  });

  const selectedEvents = eventsByDay[selectedDay] || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Financial Calendar</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Bills, EMIs, income dates, subscriptions, and recurring events in one timeline.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => shiftMonth(-1)} className="p-2.5 rounded-xl glass hover:bg-white/10"><ChevronLeft className="w-4 h-4" /></button>
          <div className="px-4 py-2 rounded-xl glass font-bold text-sm min-w-[160px] text-center">
            {MONTHS[month - 1]} {year}
          </div>
          <button onClick={() => shiftMonth(1)} className="p-2.5 rounded-xl glass hover:bg-white/10"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        {[
          { label: 'Bills', color: '#f59e0b' },
          { label: 'EMI Dates', color: '#ef4444' },
          { label: 'Income', color: '#10b981' },
          { label: 'Subscriptions', color: '#8b5cf6' },
          { label: 'Recurring', color: '#06b6d4' },
        ].map((l) => (
          <span key={l.label} className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/60 dark:bg-white/5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: l.color }} />
            {l.label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <GlassCard className="p-5 xl:col-span-2">
          <div className="grid grid-cols-7 gap-2 mb-3">
            {DAYS.map((d) => (
              <div key={d} className="text-center text-xs font-semibold text-slate-500 uppercase py-1">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: firstWeekday }).map((_, i) => <div key={`e-${i}`} className="h-20" />)}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dayEvents = eventsByDay[day] || [];
              const isToday = day === now.getDate() && month === now.getMonth() + 1 && year === now.getFullYear();
              const isSelected = day === selectedDay;
              return (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`h-20 p-2 rounded-2xl border text-left flex flex-col justify-between transition ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/10 shadow-glow-emerald'
                      : isToday
                        ? 'border-violet-500/60 bg-violet-500/10'
                        : 'border-slate-200/50 dark:border-white/5 hover:bg-slate-100/70 dark:hover:bg-white/5'
                  }`}
                >
                  <span className={`text-xs font-bold ${isToday ? 'text-violet-400' : ''}`}>{day}</span>
                  <div className="flex flex-wrap gap-1">
                    {dayEvents.slice(0, 4).map((ev) => (
                      <span
                        key={ev.id}
                        className="w-2 h-2 rounded-full"
                        style={{ background: ev.color || '#10b981' }}
                        title={ev.title}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </GlassCard>

        <GlassCard className="p-6 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <CalendarIcon className="w-5 h-5 text-emerald-500" />
            <h2 className="font-bold text-lg">{MONTHS[month - 1]} {selectedDay}, {year}</h2>
          </div>

          {selectedEvents.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              No scheduled bills, EMIs, or events on this day.
            </p>
          ) : (
            <div className="space-y-3">
              {selectedEvents.map((ev) => (
                <div key={ev.id} className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-white/5 border border-slate-200/50 dark:border-white/5 flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: ev.color || '#10b981' }} />
                      <p className="text-sm font-semibold">{ev.title}</p>
                    </div>
                    <Badge variant="slate" className="mt-1.5">{ev.type}</Badge>
                  </div>
                  <p className="text-sm font-bold">{formatCurrency(ev.amount, currency)}</p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-200/70 dark:border-white/10">
            <p className="text-xs uppercase tracking-wider text-slate-500 mb-3">All Events This Month ({events.length})</p>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between text-xs py-1.5 border-b border-white/5">
                  <span className="truncate pr-2">{ev.date?.slice(5)} · {ev.title}</span>
                  <span className="font-semibold shrink-0">{formatCurrency(ev.amount, currency)}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
