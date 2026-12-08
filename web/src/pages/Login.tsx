import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole, ShieldAlert } from 'lucide-react';
import { useToast } from '../components/ui';
import { AuthInput, AuthLayout, PasswordInput } from '../components/cover/AuthLayout';
import { useAuth } from '../lib/auth';
import { api, ApiError } from '../lib/api';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const presetEmail = (location.state as { email?: string } | null)?.email;
  const [email, setEmail] = useState(presetEmail || 'client@coverpoint.com');
  const [password, setPassword] = useState(presetEmail ? '' : 'client123');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(0);

  // Countdown while the account is in its cooldown window.
  useEffect(() => {
    if (!lockedUntil) {
      setRemaining(0);
      return;
    }
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds <= 0) setLockedUntil(null);
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const checkLockout = async (value: string) => {
    try {
      const result = await api.get<{ locked: boolean; retryAfter: number }>(
        `/auth/lockout?email=${encodeURIComponent(value.trim().toLowerCase())}`
      );
      if (result.locked && result.retryAfter > 0) {
        setLockedUntil(Date.now() + result.retryAfter * 1000);
      }
    } catch {
      /* a lockout check is best effort */
    }
  };

  useEffect(() => {
    checkLockout(email);
    // Only on first load; later checks happen when the email field loses focus.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const locked = lockedUntil !== null;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locked || busy) return;
    setBusy(true);
    setError('');
    setAttemptsLeft(null);
    try {
      const user = await login(email, password);
      toast.push({
        title: `Welcome, ${user.name.split(' ')[0]}`,
        description: 'Your appointment book is ready.',
        tone: 'success',
      });
      navigate('/book', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          const retryAfter = Number(err.data?.retryAfter || 120);
          setLockedUntil(Date.now() + retryAfter * 1000);
          setError('');
        } else if (err.status === 401) {
          setError(err.message);
          setAttemptsLeft(typeof err.data?.attemptsLeft === 'number' ? err.data.attemptsLeft : null);
        } else {
          setError(err.message);
        }
      } else {
        setError((err as Error)?.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to CoverPoint"
      subtitle="Book an appointment with a licensed insurance advisor in under two minutes."
      footer={
        <>
          New to CoverPoint?{' '}
          <Link to="/register" className="font-bold text-cover-700 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {locked && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12.5px] text-amber-800">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="h-4 w-4" />
              Too many failed attempts
            </div>
            <p className="mt-1 leading-relaxed">
              For your security, sign-in is paused. Try again in{' '}
              <span className="font-mono font-bold">
                {minutes}:{String(seconds).padStart(2, '0')}
              </span>
              .
            </p>
          </div>
        )}

        {!locked && error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
            <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              {error}
              {attemptsLeft !== null && (
                <span className="mt-0.5 block font-normal">
                  {attemptsLeft} attempt{attemptsLeft === 1 ? '' : 's'} left before a 2 minute cooldown.
                </span>
              )}
            </span>
          </div>
        )}

        <AuthInput
          label="Email address"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={(e) => checkLockout(e.target.value)}
          placeholder="you@company.com"
          autoComplete="email"
          disabled={locked}
        />

        <label className="block">
          <span className="mb-1.5 flex items-center justify-between text-[12.5px] font-bold text-ink-700">
            Password
            <Link to="/forgot-password" className="text-[11px] font-semibold text-cover-700 hover:underline">
              Forgot password?
            </Link>
          </span>
          <PasswordInput
            required
            autoFocus={Boolean(presetEmail)}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={locked}
          />
          <span className="mt-1.5 block text-[10.5px] text-ink-400">
            3 tries, then a 2 minute cooldown.
          </span>
        </label>

        <button
          type="submit"
          disabled={busy || locked}
          className="group flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-cover-900 px-5 text-[14px] font-bold text-white shadow-[0_12px_28px_-14px_rgba(10,36,51,.9)] transition-all hover:bg-cover-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? 'Signing in...' : locked ? `Try again in ${minutes}:${String(seconds).padStart(2, '0')}` : 'Sign in'}
          {!busy && !locked && (
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          )}
        </button>
      </form>
    </AuthLayout>
  );
}
