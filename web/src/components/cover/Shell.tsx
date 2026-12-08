import { NavLink, Link, useNavigate } from 'react-router-dom';
import { CalendarDays, CalendarPlus, LogOut, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../../lib/auth';
import { ROLE_LABELS } from '../../lib/booking';
import { cn, initials } from '../../lib/utils';
import { CoverLogo } from './Brand';

const NAV = [
  { to: '/book', label: 'Book appointment', short: 'Book', icon: CalendarPlus },
  { to: '/appointments', label: 'Appointments', short: 'Appointments', icon: CalendarDays },
];

function RolePill({ role }: { role?: string }) {
  const label = ROLE_LABELS[role || 'client'] || 'Client';
  const tones: Record<string, string> = {
    client: 'bg-cover-100 text-cover-700 ring-cover-200',
    underwriter: 'bg-blue-50 text-blue-700 ring-blue-200',
    admin: 'bg-ink-100 text-ink-700 ring-ink-200',
  };
  return (
    <span
      className={cn(
        'hidden items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.08em] ring-1 ring-inset sm:inline-flex',
        tones[role || 'client'] || tones.client
      )}
    >
      <ShieldCheck className="h-3 w-3" />
      {label}
    </span>
  );
}

export function CoverShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative min-h-screen bg-[#F4F8F6]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-cover-100/70 via-[#F4F8F6] to-transparent" />

      <header className="sticky top-0 z-40 border-b border-cover-900/[0.07] bg-[#F6FAF8]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link to="/book" className="shrink-0" aria-label="CoverPoint home">
            <span className="hidden sm:block">
              <CoverLogo />
            </span>
            <span className="sm:hidden">
              <CoverLogo compact />
            </span>
          </Link>

          <nav className="ml-4 hidden items-center gap-1 rounded-xl bg-white/70 p-1 ring-1 ring-cover-900/[0.06] sm:flex">
            {NAV.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex h-9 items-center gap-2 rounded-lg px-3.5 text-[13px] font-bold transition-colors',
                    isActive
                      ? 'bg-cover-900 text-white shadow-sm'
                      : 'text-ink-600 hover:bg-cover-50 hover:text-cover-800'
                  )
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2.5">
            <RolePill role={user?.role} />
            <div className="flex items-center gap-2 rounded-xl border border-cover-900/[0.07] bg-white/80 px-2 py-1.5">
              <span
                className="grid h-7 w-7 place-items-center rounded-lg text-[11px] font-extrabold text-white"
                style={{ background: user?.color || '#0E7C66' }}
              >
                {initials(user?.name || 'CoverPoint')}
              </span>
              <span className="hidden min-w-0 leading-tight md:block">
                <span className="block max-w-[140px] truncate text-[12.5px] font-bold text-ink-800">
                  {user?.name}
                </span>
                <span className="block truncate text-[10.5px] text-ink-500">
                  {ROLE_LABELS[user?.role || 'client'] || 'Client'}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={signOut}
              title="Sign out"
              aria-label="Sign out"
              className="grid h-9 w-9 place-items-center rounded-xl border border-cover-900/[0.07] bg-white/80 text-ink-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav className="flex gap-1 border-t border-cover-900/[0.05] px-4 py-2 sm:hidden">
          {NAV.map(({ to, short, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12.5px] font-bold',
                  isActive ? 'bg-cover-900 text-white' : 'text-ink-600 hover:bg-white'
                )
              }
            >
              <Icon className="h-3.5 w-3.5" />
              {short}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 pb-12 pt-7 sm:px-6 lg:pt-9">{children}</main>

      <footer className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 border-t border-cover-900/[0.06] px-6 py-5 text-[11.5px] text-ink-400 sm:flex-row sm:items-center">
        <span>CoverPoint Insurance Services</span>
        <span>Licensed advisors. No obligation. No payment required to book.</span>
      </footer>
    </div>
  );
}
