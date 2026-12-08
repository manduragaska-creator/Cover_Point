import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, LockKeyhole } from 'lucide-react';
import { useToast } from '../components/ui';
import { AuthInput, AuthLayout, PasswordInput } from '../components/cover/AuthLayout';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const longEnough = password.length >= 6;
  const matches = Boolean(password) && password === confirm;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) return setError('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Please enter a valid email address.');
    if (!longEnough) return setError('Password must be at least 6 characters.');
    if (!matches) return setError('Passwords do not match.');

    setBusy(true);
    try {
      const user = await register(email.trim(), password, name.trim());
      toast.push({
        title: `Welcome, ${user.name.split(' ')[0]}`,
        description: 'Your CoverPoint account is ready.',
        tone: 'success',
      });
      navigate('/book', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError('An account with that email already exists. Try signing in instead.');
      } else {
        setError((err as Error)?.message || 'Could not create your account.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Create your CoverPoint account"
      subtitle="Register once, then book consultations with any of our licensed advisors."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-bold text-cover-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
            <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </div>
        )}

        <AuthInput
          label="Full name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Alvin Abella"
          autoComplete="name"
        />

        <AuthInput
          label="Email address"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          autoComplete="email"
        />

        <label className="block">
          <span className="mb-1.5 flex items-center justify-between text-[12.5px] font-bold text-ink-700">
            Password
            <span className="text-[11px] font-medium text-ink-400">At least 6 characters</span>
          </span>
          <PasswordInput
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
            autoComplete="new-password"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[12.5px] font-bold text-ink-700">Confirm password</span>
          <PasswordInput
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat your password"
            autoComplete="new-password"
          />
        </label>

        <div className="grid gap-1.5 rounded-xl bg-ink-50 px-3.5 py-3 text-[11.5px] text-ink-500">
          {[
            { ok: longEnough, text: 'At least 6 characters' },
            { ok: matches, text: 'Both passwords match' },
          ].map((rule) => (
            <span key={rule.text} className="flex items-center gap-2">
              <span
                className={
                  rule.ok
                    ? 'grid h-4 w-4 place-items-center rounded-full bg-cover-600 text-white'
                    : 'grid h-4 w-4 place-items-center rounded-full bg-ink-200 text-ink-400'
                }
              >
                <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
              </span>
              <span className={rule.ok ? 'font-semibold text-cover-800' : ''}>{rule.text}</span>
            </span>
          ))}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="group flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-cover-900 px-5 text-[14px] font-bold text-white shadow-[0_12px_28px_-14px_rgba(10,36,51,.9)] transition-all hover:bg-cover-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? 'Creating account...' : 'Create account'}
          {!busy && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
        </button>
      </form>
    </AuthLayout>
  );
}
