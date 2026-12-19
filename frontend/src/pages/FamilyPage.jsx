import React, { useEffect, useState } from 'react';
import { Copy, Mail, Shield, Trash2, UserPlus, Users } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, GlassCard, Modal, PageHeader } from '../components/ui';
import { formatCurrency, timeAgo } from '../utils/format';

export default function FamilyPage() {
  const { currency, isAdmin, hideAmounts } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [memberForm, setMemberForm] = useState({ displayName: '', email: '', relationLabel: 'Spouse', role: 'MEMBER', monthlyAllowance: '' });
  const [inviteForm, setInviteForm] = useState({ email: '', invitedName: '', relationLabel: 'Member', role: 'MEMBER' });

  const load = () => api.get('/family').then(setData).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const copyCode = () => {
    navigator.clipboard?.writeText(data?.family?.inviteCode || '');
    toast.success('Family invite code copied!');
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      await api.post('/family/members', { ...memberForm, monthlyAllowance: Number(memberForm.monthlyAllowance || 0) });
      toast.success('Family member added!');
      setAddOpen(false);
      setMemberForm({ displayName: '', email: '', relationLabel: 'Spouse', role: 'MEMBER', monthlyAllowance: '' });
      load();
    } catch (err) { toast.error(err.message); }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/family/invitations', inviteForm);
      toast.success(`Invitation created for ${res.email}`);
      setInviteOpen(false);
      setInviteForm({ email: '', invitedName: '', relationLabel: 'Member', role: 'MEMBER' });
      load();
    } catch (err) { toast.error(err.message); }
  };

  const removeMember = async (id) => {
    if (!confirm('Remove this member from the family?')) return;
    try { await api.del(`/family/members/${id}`); toast.success('Member removed'); load(); } catch (err) { toast.error(err.message); }
  };

  return (
    <div>
      <PageHeader
        title="Family Hub"
        subtitle="Manage members, roles, invitations, and household contributions."
        actions={isAdmin && (
          <>
            <button onClick={() => setInviteOpen(true)} className="btn-secondary"><Mail className="h-4 w-4" /> Send Invite</button>
            <button onClick={() => setAddOpen(true)} className="btn-primary"><UserPlus className="h-4 w-4" /> Add Member</button>
          </>
        )}
      />

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <GlassCard className="p-5">
          <div className="text-xs text-slate-500">Family Name</div>
          <div className="mt-1 text-xl font-extrabold">{data?.family?.name || '—'}</div>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 font-mono font-bold text-emerald-500">{data?.family?.inviteCode}</span>
            <button onClick={copyCode} className="text-slate-400 hover:text-emerald-400"><Copy className="h-4 w-4" /></button>
          </div>
        </GlassCard>
        <GlassCard className="p-5">
          <div className="text-xs text-slate-500">Active Members</div>
          <div className="mt-1 text-2xl font-extrabold flex items-center gap-2"><Users className="h-5 w-5 text-violet-400" /> {data?.members?.length || 0}</div>
        </GlassCard>
        <GlassCard className="p-5">
          <div className="text-xs text-slate-500">Shared Household Spend (This Month)</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-500">{hideAmounts ? '••••' : formatCurrency(data?.sharedMonthlyExpenses, currency)}</div>
        </GlassCard>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 mb-6">
        {(data?.members || []).map((m) => (
          <GlassCard key={m.id} hover className="p-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white" style={{ backgroundColor: m.avatarColor || '#10b981' }}>
                  {m.displayName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-sm">{m.displayName}</div>
                  <div className="text-[11px] text-slate-500">{m.relationLabel}</div>
                </div>
              </div>
              {isAdmin && m.role !== 'ADMIN' && (
                <button onClick={() => removeMember(m.id)} className="text-slate-400 hover:text-rose-500"><Trash2 className="h-4 w-4" /></button>
              )}
            </div>
            <div className="mt-3"><Badge tone={m.role === 'ADMIN' ? 'emerald' : 'violet'}><Shield className="h-3 w-3" /> {m.role}</Badge></div>
            <div className="mt-4 space-y-1.5 text-xs border-t border-slate-200/70 dark:border-white/[0.06] pt-3">
              <div className="flex justify-between"><span className="text-slate-500">Contributed</span><span className="font-semibold text-emerald-500">{hideAmounts ? '••••' : formatCurrency(m.monthlyContributed, currency)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Spent</span><span className="font-semibold text-rose-400">{hideAmounts ? '••••' : formatCurrency(m.monthlySpent, currency)}</span></div>
            </div>
          </GlassCard>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-5">
          <h3 className="text-base font-bold mb-3">Pending &amp; Recent Invitations</h3>
          {(data?.invitations || []).length === 0 ? (
            <p className="text-xs text-slate-500">No invitations sent yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.invitations.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-white/[0.03] px-3.5 py-2.5 text-xs">
                  <div>
                    <div className="font-semibold">{inv.invitedName || inv.email}</div>
                    <div className="text-slate-500">{inv.email} · {inv.relationLabel}</div>
                  </div>
                  <Badge tone={inv.status === 'ACCEPTED' ? 'emerald' : 'amber'}>{inv.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
        <GlassCard className="p-5">
          <h3 className="text-base font-bold mb-3">Family Activity History</h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {(data?.activity || []).map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-2 text-xs border-b border-slate-200/50 dark:border-white/[0.04] pb-2">
                <div><span className="font-semibold">{a.userName}</span> — {a.details}</div>
                <span className="text-slate-400 shrink-0">{timeAgo(a.createdAt)}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Family Member">
        <form onSubmit={handleAddMember} className="space-y-3.5">
          <div><label className="label-text">Full Name</label><input required className="input-field" value={memberForm.displayName} onChange={(e) => setMemberForm({ ...memberForm, displayName: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-text">Relation</label><input className="input-field" value={memberForm.relationLabel} onChange={(e) => setMemberForm({ ...memberForm, relationLabel: e.target.value })} /></div>
            <div><label className="label-text">Role</label><select className="input-field" value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}><option value="MEMBER">Member</option><option value="ADMIN">Admin</option></select></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-text">Email (Optional)</label><input type="email" className="input-field" value={memberForm.email} onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })} /></div>
            <div><label className="label-text">Monthly Allowance</label><input type="number" className="input-field" value={memberForm.monthlyAllowance} onChange={(e) => setMemberForm({ ...memberForm, monthlyAllowance: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setAddOpen(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Add Member</button></div>
        </form>
      </Modal>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Family Member by Email">
        <form onSubmit={handleInvite} className="space-y-3.5">
          <div><label className="label-text">Email Address</label><input type="email" required className="input-field" value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-text">Name</label><input className="input-field" value={inviteForm.invitedName} onChange={(e) => setInviteForm({ ...inviteForm, invitedName: e.target.value })} /></div>
            <div><label className="label-text">Relation</label><input className="input-field" value={inviteForm.relationLabel} onChange={(e) => setInviteForm({ ...inviteForm, relationLabel: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setInviteOpen(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Send Invitation</button></div>
        </form>
      </Modal>
    </div>
  );
}
