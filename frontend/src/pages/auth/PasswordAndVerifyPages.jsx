import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import AuthLayout from './AuthLayout';
import { api } from '../../services/api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const data = await api.post('/auth/forgot-password', { email });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your email and we’ll generate a secure password reset token."
      footer={<Link to="/login" className="font-semibold text-emerald-500 hover:underline">Back to Sign In</Link>}
    >
      {result ? (
        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-600 dark:text-emerald-300">
            <div className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4" /> Reset request received</div>
            <p className="mt-1 text-xs">{result.message}</p>
          </div>
          {result.resetTokenPreview && (
            <div className="rounded-xl bg-slate-100 dark:bg-white/[0.05] p-3.5 text-xs space-y-2">
              <div className="font-semibold text-slate-500">Dev Preview Reset Token:</div>
              <code className="block break-all rounded bg-slate-900/80 p-2 text-emerald-400">{result.resetTokenPreview}</code>
              <Link to={`/reset-password?token=${result.resetTokenPreview}`} className="btn-primary w-full text-xs">
                Reset Password Now
              </Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">{error}</div>}
          <div>
            <label className="label-text">Email Address</label>
            <input type="email" required className="input-field" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send Reset Link
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const params = new URLSearchParams(window.location.search);
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await api.post('/auth/reset-password', { token, newPassword, confirmPassword });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      subtitle="Create a strong new password for your FAMORA account."
      footer={<Link to="/login" className="font-semibold text-emerald-500 hover:underline">Back to Sign In</Link>}
    >
      {done ? (
        <div className="space-y-4 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <p className="text-sm font-medium">Password reset successfully!</p>
          <Link to="/login" className="btn-primary w-full">Sign In</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">{error}</div>}
          <div>
            <label className="label-text">Reset Token</label>
            <input required className="input-field" value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input type="password" required className="input-field" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div>
            <label className="label-text">Confirm Password</label>
            <input type="password" required className="input-field" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Update Password
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

export function VerifyEmailPage() {
  const params = new URLSearchParams(window.location.search);
  const [token, setToken] = useState(params.get('token') || sessionStorage.getItem('famora_verify_preview') || '');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setStatus('');
    try {
      const data = await api.post('/auth/verify-email', { token });
      setStatus(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Confirm your email address to secure your family workspace."
      footer={<Link to="/dashboard" className="font-semibold text-emerald-500 hover:underline">Go to Dashboard</Link>}
    >
      <form onSubmit={handleVerify} className="space-y-4">
        {status && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400">{status}</div>}
        {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">{error}</div>}
        <div>
          <label className="label-text">Verification Token</label>
          <input required className="input-field" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste your verification token" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Verify Email
        </button>
      </form>
    </AuthLayout>
  );
}
