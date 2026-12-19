import React, { useState } from 'react';
import {
  User, Users, Bell, Lock, Palette, EyeOff, Save, Trash2, Sun, Moon,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { GlassCard, Button, Input, Select } from '../components/ui';

export default function SettingsPage() {
  const { user, refreshProfile, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [tab, setTab] = useState('profile');
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    currency: user?.currency || 'INR',
    preferredLanguage: user?.preferredLanguage || 'en',
    themePreference: theme,
    notificationBudgetAlerts: user?.notificationBudgetAlerts ?? true,
    notificationBillReminders: user?.notificationBillReminders ?? true,
    notificationEmiReminders: user?.notificationEmiReminders ?? true,
    notificationFamilyActivity: user?.notificationFamilyActivity ?? true,
    notificationSavingsUpdates: user?.notificationSavingsUpdates ?? true,
    privacyHideAmounts: user?.privacyHideAmounts ?? false,
  });

  const [fam, setFam] = useState({
    name: user?.familyName || '',
    currency: user?.currency || 'INR',
    monthlyIncome: user?.familyMonthlyIncome || '',
    monthlyBudget: user?.familyMonthlyBudget || '',
    emergencyFundTargetMonths: user?.emergencyFundTargetMonths || 6,
  });

  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const saveProfile = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      await api.auth.updateProfile({ ...profile, themePreference: theme });
      await refreshProfile();
      toast.success('Profile & preferences saved!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveFamily = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.family.updateSettings({
        ...fam,
        monthlyIncome: fam.monthlyIncome ? Number(fam.monthlyIncome) : 0,
        monthlyBudget: fam.monthlyBudget ? Number(fam.monthlyBudget) : 0,
        emergencyFundTargetMonths: Number(fam.emergencyFundTargetMonths || 6),
      });
      await refreshProfile();
      toast.success('Family settings updated!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    setSaving(true);
    try {
      await api.auth.changePassword(pwd);
      toast.success('Password changed successfully!');
      setPwd({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirm('Are you sure you want to deactivate your account? You will be signed out.')) return;
    try {
      await api.auth.deactivate();
      toast.success('Account deactivated');
      logout();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile & Currency', icon: User },
    { id: 'family', label: 'Family Settings', icon: Users },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Theme & Privacy', icon: Palette },
    { id: 'security', label: 'Security & Account', icon: Lock },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Personalize currency, language, notifications, privacy, appearance, and account security.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              tab === id
                ? 'bg-gradient-to-r from-emerald-500 to-violet-600 text-white shadow'
                : 'glass text-slate-600 dark:text-slate-300 hover:bg-white/10'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <GlassCard className="p-6">
          <form onSubmit={saveProfile} className="space-y-4 max-w-xl">
            <Input label="Full Name" value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
            <Input label="Email Address" value={user?.email || ''} disabled />
            <Input label="Phone Number" value={profile.phoneNumber} onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })} />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Currency" value={profile.currency} onChange={(e) => setProfile({ ...profile, currency: e.target.value })}>
                <option value="INR">INR (₹) — Indian Rupee</option>
                <option value="USD">USD ($) — US Dollar</option>
                <option value="EUR">EUR (€) — Euro</option>
                <option value="GBP">GBP (£) — British Pound</option>
                <option value="AED">AED — UAE Dirham</option>
              </Select>
              <Select label="Preferred Language" value={profile.preferredLanguage} onChange={(e) => setProfile({ ...profile, preferredLanguage: e.target.value })}>
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="kn">Kannada (ಕನ್ನಡ)</option>
              </Select>
            </div>
            <Button type="submit" loading={saving} icon={Save}>Save Changes</Button>
          </form>
        </GlassCard>
      )}

      {tab === 'family' && (
        <GlassCard className="p-6">
          <form onSubmit={saveFamily} className="space-y-4 max-w-xl">
            <Input label="Family Name" value={fam.name} onChange={(e) => setFam({ ...fam, name: e.target.value })} />
            <div className="grid grid-cols-2 gap-4">
              <Input label={`Monthly Household Income (${fam.currency})`} type="number" value={fam.monthlyIncome} onChange={(e) => setFam({ ...fam, monthlyIncome: e.target.value })} />
              <Input label={`Monthly Budget Target (${fam.currency})`} type="number" value={fam.monthlyBudget} onChange={(e) => setFam({ ...fam, monthlyBudget: e.target.value })} />
            </div>
            <Input label="Emergency Fund Target (Months of Expenses)" type="number" min="1" max="24" value={fam.emergencyFundTargetMonths} onChange={(e) => setFam({ ...fam, emergencyFundTargetMonths: e.target.value })} />
            <Button type="submit" loading={saving} icon={Save}>Update Family Settings</Button>
          </form>
        </GlassCard>
      )}

      {tab === 'notifications' && (
        <GlassCard className="p-6 space-y-4 max-w-xl">
          {[
            ['notificationBudgetAlerts', 'Budget Limit Warnings', 'Alert when categories exceed threshold or 100%'],
            ['notificationBillReminders', 'Upcoming Bill Reminders', 'Notify before electricity, internet, or rent due dates'],
            ['notificationEmiReminders', 'EMI Payment Reminders', 'Monthly loan auto-debit and due date alerts'],
            ['notificationFamilyActivity', 'Family Activity Alerts', 'See when members add shared expenses or join'],
            ['notificationSavingsUpdates', 'Savings Goal Milestones', 'Celebrate progress & completed family targets'],
          ].map(([key, title, desc]) => (
            <label key={key} className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-100/70 dark:bg-white/5 cursor-pointer">
              <div>
                <p className="font-semibold text-sm">{title}</p>
                <p className="text-xs text-slate-500">{desc}</p>
              </div>
              <input
                type="checkbox"
                checked={!!profile[key]}
                onChange={(e) => setProfile({ ...profile, [key]: e.target.checked })}
                className="w-5 h-5 accent-emerald-500"
              />
            </label>
          ))}
          <Button onClick={saveProfile} loading={saving} icon={Save}>Save Preferences</Button>
        </GlassCard>
      )}

      {tab === 'appearance' && (
        <GlassCard className="p-6 space-y-6 max-w-xl">
          <div>
            <p className="font-semibold text-sm mb-3">Theme Mode</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setTheme('dark')}
                className={`p-4 rounded-2xl border flex items-center gap-3 transition ${theme === 'dark' ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/10'}`}
              >
                <Moon className="w-5 h-5 text-violet-400" />
                <div className="text-left">
                  <p className="font-semibold text-sm">Dark Mode</p>
                  <p className="text-[11px] text-slate-500">Deep navy fintech SaaS</p>
                </div>
              </button>
              <button
                onClick={() => setTheme('light')}
                className={`p-4 rounded-2xl border flex items-center gap-3 transition ${theme === 'light' ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-200 dark:border-white/10'}`}
              >
                <Sun className="w-5 h-5 text-amber-500" />
                <div className="text-left">
                  <p className="font-semibold text-sm">Light Mode</p>
                  <p className="text-[11px] text-slate-500">Clean crisp daylight</p>
                </div>
              </button>
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-100/70 dark:bg-white/5 cursor-pointer">
            <div className="flex items-center gap-3">
              <EyeOff className="w-5 h-5 text-emerald-500" />
              <div>
                <p className="font-semibold text-sm">Privacy Mode — Hide Amounts</p>
                <p className="text-xs text-slate-500">Mask currency figures across dashboard cards when sharing screen</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={!!profile.privacyHideAmounts}
              onChange={(e) => setProfile({ ...profile, privacyHideAmounts: e.target.checked })}
              className="w-5 h-5 accent-emerald-500"
            />
          </label>
          <Button onClick={saveProfile} loading={saving} icon={Save}>Save Display Preferences</Button>
        </GlassCard>
      )}

      {tab === 'security' && (
        <div className="space-y-6 max-w-xl">
          <GlassCard className="p-6">
            <h2 className="font-bold text-lg mb-4">Change Password</h2>
            <form onSubmit={changePassword} className="space-y-4">
              <Input label="Current Password" type="password" required value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} />
              <Input label="New Password" type="password" required value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} />
              <Input label="Confirm New Password" type="password" required value={pwd.confirmPassword} onChange={(e) => setPwd({ ...pwd, confirmPassword: e.target.value })} />
              <Button type="submit" loading={saving} icon={Lock}>Update Password</Button>
            </form>
          </GlassCard>

          <GlassCard className="p-6 border border-rose-500/30">
            <h2 className="font-bold text-lg text-rose-500">Account Management</h2>
            <p className="text-xs text-slate-500 mt-1 mb-4">Deactivating your account signs you out immediately. Contact your family admin to reactivate.</p>
            <Button variant="danger" icon={Trash2} onClick={handleDeactivate}>Deactivate Account</Button>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
