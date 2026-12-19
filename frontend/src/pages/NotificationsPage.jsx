import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, CheckCheck, AlertTriangle, Info, CheckCircle2, ShieldAlert, ArrowRight,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatRelativeTime } from '../utils/format';
import { GlassCard, Button, Badge, EmptyState } from '../components/ui';

const severityConfig = {
  DANGER: { icon: ShieldAlert, color: 'text-rose-500 bg-rose-500/15', badge: 'rose' },
  WARNING: { icon: AlertTriangle, color: 'text-amber-500 bg-amber-500/15', badge: 'amber' },
  SUCCESS: { icon: CheckCircle2, color: 'text-emerald-500 bg-emerald-500/15', badge: 'emerald' },
  INFO: { icon: Info, color: 'text-violet-400 bg-violet-500/15', badge: 'violet' },
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [filter, setFilter] = useState('ALL');

  const load = async () => {
    try {
      const res = await api.notifications.list();
      setItems(res.items || []);
      setUnread(res.unreadCount || 0);
    } catch (e) {
      toast.error(e.message);
    }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (n) => {
    try {
      await api.notifications.markRead(n.id);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const markAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      toast.success('All notifications marked read');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const shown = filter === 'UNREAD' ? items.filter((n) => !n.isRead) : items;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-3">
            Notifications
            {unread > 0 && <Badge variant="emerald">{unread} unread</Badge>}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Budget warnings, upcoming bills, EMI reminders, family activity, and AI insights.
          </p>
        </div>
        {unread > 0 && (
          <Button variant="secondary" icon={CheckCheck} onClick={markAllRead}>Mark all read</Button>
        )}
      </div>

      <div className="flex gap-2 p-1 rounded-2xl bg-slate-200/70 dark:bg-white/5 w-fit">
        {['ALL', 'UNREAD'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${filter === f ? 'bg-gradient-to-r from-emerald-500 to-violet-600 text-white' : 'text-slate-500'}`}
          >
            {f === 'ALL' ? `All (${items.length})` : `Unread (${unread})`}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={Bell} title="You're all caught up!" description="No notifications to review right now." />
      ) : (
        <div className="space-y-3">
          {shown.map((n) => {
            const cfg = severityConfig[n.severity] || severityConfig.INFO;
            const Icon = cfg.icon;
            return (
              <GlassCard
                key={n.id}
                className={`p-4 flex items-start gap-4 transition ${!n.isRead ? 'ring-1 ring-emerald-500/35 bg-emerald-500/[0.03]' : 'opacity-80'}`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cfg.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm">{n.title}</h3>
                    <span className="text-[11px] text-slate-400 shrink-0">{formatRelativeTime(n.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-300 mt-1">{n.message}</p>
                  <div className="flex items-center gap-3 mt-2.5">
                    {n.actionUrl && n.actionUrl !== '/' && (
                      <button
                        onClick={() => { if (!n.isRead) markRead(n); navigate(n.actionUrl); }}
                        className="text-xs font-semibold text-emerald-500 hover:text-emerald-400 flex items-center gap-1"
                      >
                        View details <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                    {!n.isRead && (
                      <button onClick={() => markRead(n)} className="text-xs text-slate-400 hover:text-slate-200">
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
