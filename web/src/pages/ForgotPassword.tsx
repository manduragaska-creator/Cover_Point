import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, LockKeyhole, MailCheck } from 'lucide-react';
import { useToast } from '../components/ui';
import { AuthInput, AuthLayout, PasswordInput } from '../components/cover/AuthLayout';
import { api, ApiError } from '../lib/api';

type Step = 'email' | 'reset' | 'done';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const result = await api.post<{ ok: boolean; demoCode?: string; expiresIn: number }>(
        '/auth/forgot-password',
        { email: clean }
      );
      setEmail(clean);
      setCode(result.demoCode || '');
      setDemoCode(result.demoCode || '');
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send a reset code.');
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6 digit reset code.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { email, code: code.trim(), password });
      toast.push({ title: 'Password updated', description: 'Sign in with your new password.', tone: 'success' });
      setStep('done');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update your password.');
    } finally {
      setBusy(false);
    }
  };

  const goSignIn = () => navigate('/login', { state: { email } });

  if (step === 'done') {
    return (
      <AuthLayout
        kicker="Account recovery"
        title="Password updated"
        subtitle={`The password for ${email} has been changed.`}
        footer={
          <>
            Remembered it after all?{' '}
            <Link to="/login" className="font-bold text-cover-700 hover:underline">
              Sign in
            </Link>
          </>
        }
      >
        <div className="rounded-2xl border border-cover-100 bg-cover-50/60 p-5 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cover-600 text-white shadow-sm">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <p className="mt-4 text-[14px] font-extrabold text-cover-950">You are all set</p>
          <p className="mx-auto mt-1 max-w-[280px] text-[12.5px] leading-relaxed text-ink-500">
            Use your new password the next time you sign in. Your appointments are untouched.
          </p>
          <button
            type="button"
            autoFocus
            onClick={goSignIn}
            className="group mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-cover-900 px-5 text-[14px] font-bold text-white shadow-[0_12px_28px_-14px_rgba(10,36,51,.9)] transition-all hover:bg-cover-800"
          >
            Sign in with new password
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (step === 'reset') {
    return (
      <AuthLayout
        kicker="Account recovery"
        title="Enter your reset code"
        subtitle={`We sent a 6 digit code to ${email}.`}
        footer={
          <>
            Wrong email?{' '}
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setError('');
                setCode('');
                setPassword('');
                setConfirm('');
              }}
              className="font-bold text-cover-700 hover:underline"
            >
              Start again
            </button>
          </>
        }
      >
        <form onSubmit={resetPassword} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
              <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {error}
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-cover-100 bg-cover-50/60 px-3.5 py-2.5 text-[11.5px] leading-relaxed text-cover-900">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-cover-600" />
            <span>
              {demoCode ? (
                <>
                  <span className="font-extrabold">Demo mode:</span> the code has been filled in for
                  you, so you can go straight to a new password.
                </>
              ) : (
                <>Enter the code from the email, then choose a new password.</>
              )}
            </span>
          </div>

          <AuthInput
            label="Reset code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6 digit code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="tracking-[0.3em] font-mono"
          />

          <label className="block">
            <span className="mb-1.5 flex items-center justify-between text-[12.5px] font-bold text-ink-700">
              New password
              <span className="text-[11px] font-medium text-ink-400">At least 6 characters</span>
            </span>
            <PasswordInput
              autoFocus
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Type your new password"
              autoComplete="new-password"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[12.5px] font-bold text-ink-700">Confirm new password</span>
            <PasswordInput
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Repeat your new password"
              autoComplete="new-password"
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            className="group flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-cover-900 px-5 text-[14px] font-bold text-white shadow-[0_12px_28px_-14px_rgba(10,36,51,.9)] transition-all hover:bg-cover-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Updating...' : 'Update password'}
            {!busy && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
          </button>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      kicker="Account recovery"
      title="Forgot your password?"
      subtitle="Enter the email you use for CoverPoint and we will send you a reset code."
      footer={
        <>
          Remembered it?{' '}
          <Link to="/login" className="font-bold text-cover-700 hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      <form onSubmit={requestCode} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
            <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex items-start gap-2.5 rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-500">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-cover-600" />
          In this demo the reset code is filled in automatically after this step, so you can jump
          straight to typing a new password.
        </div>

        <AuthInput
          label="Email address"
          type="email"
          required
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          autoComplete="email"
        />

        <button
          type="submit"
          disabled={busy}
          className="group flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-cover-900 px-5 text-[14px] font-bold text-white shadow-[0_12px_28px_-14px_rgba(10,36,51,.9)] transition-all hover:bg-cover-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? 'Sending code...' : 'Send reset code'}
          {!busy && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
        </button>

        <Link
          to="/login"
          className="flex h-9 items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-bold text-ink-500 hover:bg-ink-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      </form>
    </AuthLayout>
  );
}
