import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';

/** Shared frame for the sign-in and sign-up screens: one centered column. */
export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  kicker = 'Welcome back',
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  kicker?: string;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F6F4] px-4 py-12">
      <div className="w-full max-w-[420px]">
        <div className="flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-cover-600">
          <ShieldCheck className="h-3.5 w-3.5" />
          {kicker}
        </div>

        <h1 className="mt-3 text-[30px] font-extrabold leading-tight tracking-[-0.035em] text-cover-950">
          {title}
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-500">{subtitle}</p>

        <div className="mt-7">{children}</div>

        <div className="mt-6 text-center text-[13px] text-ink-500">{footer}</div>
      </div>
    </div>
  );
}

export function AuthInput({
  label,
  hint,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-[12.5px] font-bold text-ink-700">
        {label}
        {hint && <span className="text-[11px] font-medium text-ink-400">{hint}</span>}
      </span>
      <input
        {...props}
        className={cn(
          'h-11 w-full rounded-xl border border-ink-200 bg-white px-3.5 text-[14px] text-ink-900 placeholder:text-ink-400',
          'transition-shadow focus:border-cover-500 focus:outline-none focus:ring-4 focus:ring-cover-500/10',
          className
        )}
      />
    </label>
  );
}

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        {...props}
        type={show ? 'text' : 'password'}
        className={cn(
          'h-11 w-full rounded-xl border border-ink-200 bg-white px-3.5 pr-11 text-[14px] text-ink-900 placeholder:text-ink-400',
          'transition-shadow focus:border-cover-500 focus:outline-none focus:ring-4 focus:ring-cover-500/10',
          props.className
        )}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-ink-400 transition-colors hover:bg-ink-100 hover:text-ink-700"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
      <path d="M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a17.7 17.7 0 0 1-3.4 4.5" strokeLinecap="round" />
      <path d="M6.6 6.6A17.6 17.6 0 0 0 2 11s3.5 7 10 7a9.3 9.3 0 0 0 5.4-1.6" strokeLinecap="round" />
      <path d="M3 3l18 18" strokeLinecap="round" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" strokeLinecap="round" />
    </svg>
  );
}
