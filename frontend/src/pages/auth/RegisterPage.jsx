import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CURRENCIES } from '../../utils/format';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    familyName: '',
    currency: 'INR',
    preferredLanguage: 'en',
    password: '',
    confirmPassword: '',
    inviteToken: params.get('invite') || '',
  });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const pwdScore = [
    form.password.length >= 8,
    /[A-Z]/.test(form.password),
    /[a-z]/.test(form.password),
    /\d/.test(form.password),
  ].filter(Boolean).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (pwdScore < 4) {
      setError('Password must be 8+ characters with uppercase, lowercase, and a number.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const data = await register(form);
      toast.success('Family workspace created!');
      if (data.verificationTokenPreview) {
        sessionStorage.setItem('famora_verify_preview', data.verificationTokenPreview);
      }
      navigate(form.inviteToken ? '/dashboard' : '/onboarding');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your family account"
      subtitle="Start managing budgets, goals, and expenses together."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-500 hover:underline">Sign in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-500">
            {error}
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label-text">Full Name</label>
            <input required className="input-field" placeholder="Arjun Sharma" value={form.fullName} onChange={set('fullName')} />
          </div>
          <div>
            <label className="label-text">Phone Number</label>
            <input className="input-field" placeholder="+91 98765 43210" value={form.phoneNumber} onChange={set('phoneNumber')} />
          </div>
        </div>
        <div>
          <label className="label-text">Email Address</label>
          <input type="email" required className="input-field" placeholder="family@example.com" value={form.email} onChange={set('email')} />
        </div>
        {!form.inviteToken && (
          <div>
            <label className="label-text">Family Name</label>
            <input required className="input-field" placeholder="The Sharma Family" value={form.familyName} onChange={set('familyName')} />
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label-text">Currency</label>
            <select className="input-field" value={form.currency} onChange={set('currency')}>
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label-text">Language</label>
            <select className="input-field" value={form.preferredLanguage} onChange={set('preferredLanguage')}>
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
              <option value="ta">Tamil (தமிழ்)</option>
              <option value="te">Telugu (తెలుగు)</option>
            </select>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label-text">Password</label>
            <div className="relative">
              <input type={showPwd ? 'text' : 'password'} required className="input-field pr-9" placeholder="Min 8 chars" value={form.password} onChange={set('password')} />
              <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="label-text">Confirm Password</label>
            <input type={showPwd ? 'text' : 'password'} required className="input-field" placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} />
          </div>
        </div>

        {/* Password strength bar */}
        {form.password && (
          <div className="space-y-1">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-1.5 rounded-full transition-colors ${
                    i <= pwdScore ? (pwdScore === 4 ? 'bg-emerald-500' : pwdScore >= 3 ? 'bg-amber-400' : 'bg-rose-500') : 'bg-slate-200 dark:bg-white/10'
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] text-slate-500">Use 8+ chars with uppercase, lowercase &amp; a number.</p>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full py-3 mt-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          {loading ? 'Creating workspace...' : 'Create Account'}
        </button>
      </form>
    </AuthLayout>
  );
}
