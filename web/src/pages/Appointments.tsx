import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  Mail,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ui';
import { CoverShell } from '../components/cover/Shell';
import { AdvisorAvatar } from '../components/cover/Brand';
import {
  STATUS_STYLES,
  bookingReference,
  formatShortDate,
  formatTimeRange,
  isPast,
  todayKey,
  type Appointment,
} from '../lib/booking';
import { cn } from '../lib/utils';

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.06em]',
        STATUS_STYLES[status] || STATUS_STYLES.confirmed
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          status === 'confirmed' && 'bg-cover-500',
          status === 'completed' && 'bg-ink-400',
          status === 'cancelled' && 'bg-red-500'
        )}
      />
      {status}
    </span>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof CalendarCheck2;
  tone: 'cover' | 'blue' | 'ink' | 'red';
}) {
  const tones = {
    cover: 'bg-cover-50 text-cover-700',
    blue: 'bg-blue-50 text-blue-700',
    ink: 'bg-ink-100 text-ink-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-cover-900/[0.07] bg-white p-4 shadow-card">
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', tones[tone])}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-[20px] font-extrabold leading-none tracking-[-0.03em] text-ink-900">{value}</p>
        <p className="mt-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink-400">{label}</p>
      </div>
    </div>
  );
}

export default function Appointments() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const isStaff = user?.role === 'underwriter' || user?.role === 'admin';

  const [view, setView] = useState<'upcoming' | 'all'>('upcoming');
  const [search, setSearch] = useState('');

  const appointmentsQuery = useQuery({
    queryKey: ['appointments'],
    queryFn: () => api.get<{ appointments: Appointment[] }>('/appointments'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'completed' | 'cancelled' }) =>
      api.patch(`/appointments/${id}`, { status }),
    onSuccess: (result: any, variables) => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['availability'] });
      toast.push({
        title: variables.status === 'completed' ? 'Appointment completed' : 'Appointment cancelled',
        description: result?.appointment?.advisorName
          ? `${result.appointment.advisorName} - ${formatShortDate(result.appointment.date)}`
          : undefined,
        tone: 'success',
      });
    },
    onError: (error: any) => {
      toast.push({
        title: 'Could not update appointment',
        description: error?.message || 'Please try again.',
        tone: 'error',
      });
    },
  });

  const appointments = appointmentsQuery.data?.appointments || [];

  const stats = useMemo(() => {
    const upcoming = appointments.filter(
      (a) => a.status === 'confirmed' && !isPast(a.date, a.endTime)
    );
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const weekEnd = new Date();
    weekEnd.setDate(weekEnd.getDate() + 7);
    const weekKey = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth() + 1).padStart(2, '0')}-${String(weekEnd.getDate()).padStart(2, '0')}`;
    return {
      upcoming: upcoming.length,
      thisWeek: upcoming.filter((a) => a.date >= todayKey && a.date <= weekKey).length,
      completed: appointments.filter((a) => a.status === 'completed').length,
      cancelled: appointments.filter((a) => a.status === 'cancelled').length,
    };
  }, [appointments]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return appointments.filter((appointment) => {
      if (view === 'upcoming') {
        if (appointment.status !== 'confirmed' || isPast(appointment.date, appointment.endTime)) return false;
      }
      if (!needle) return true;
      return [
        appointment.firstName,
        appointment.lastName,
        appointment.email,
        appointment.advisorName,
        appointment.insuranceType,
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [appointments, view, search]);

  const cancel = (appointment: Appointment) => {
    const name = `${appointment.firstName} ${appointment.lastName}`;
    if (!window.confirm(`Cancel the appointment for ${name} on ${formatShortDate(appointment.date)}?`)) return;
    statusMutation.mutate({ id: appointment.id, status: 'cancelled' });
  };

  const complete = (appointment: Appointment) => {
    statusMutation.mutate({ id: appointment.id, status: 'completed' });
  };

  return (
    <CoverShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-cover-600">
            <CalendarCheck2 className="h-3 w-3" />
            {isStaff ? 'Appointment book' : 'Your schedule'}
          </p>
          <h1 className="mt-2 text-[27px] font-extrabold tracking-[-0.035em] text-cover-950 sm:text-[32px]">
            {isStaff ? 'All appointments' : 'My appointments'}
          </h1>
          <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-ink-500">
            {isStaff
              ? 'Every consultation booked with the CoverPoint advisory team.'
              : 'Review, track or cancel the consultations you have booked.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/book')}
          className="flex h-11 items-center justify-center gap-2 self-start rounded-xl bg-cover-900 px-5 text-[13px] font-bold text-white transition-colors hover:bg-cover-800 sm:self-auto"
        >
          <CalendarPlus className="h-4 w-4" />
          Book appointment
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Upcoming" value={stats.upcoming} icon={CalendarDays} tone="cover" />
        <StatCard label="Next 7 days" value={stats.thisWeek} icon={Clock3} tone="blue" />
        <StatCard label="Completed" value={stats.completed} icon={CheckCircle2} tone="ink" />
        <StatCard label="Cancelled" value={stats.cancelled} icon={XCircle} tone="red" />
      </div>

      <div className="mt-5 rounded-3xl border border-cover-900/[0.07] bg-white shadow-card">
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-1 rounded-xl bg-ink-50 p-1">
            {(['upcoming', 'all'] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setView(option)}
                className={cn(
                  'h-8 rounded-lg px-3 text-[11.5px] font-extrabold capitalize transition-colors',
                  view === option
                    ? 'bg-white text-cover-900 shadow-sm'
                    : 'text-ink-500 hover:text-ink-800'
                )}
              >
                {option}
              </button>
            ))}
          </div>

          {isStaff && (
            <label className="relative block w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search client, advisor or coverage"
                className="h-9 w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 text-[12px] text-ink-800 placeholder:text-ink-400 focus:border-cover-500 focus:outline-none focus:ring-4 focus:ring-cover-500/10"
              />
            </label>
          )}

          {!isStaff && (
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-400">
              <ShieldCheck className="h-3.5 w-3.5 text-cover-600" />
              Booked under {user?.email}
            </p>
          )}
        </div>

        {appointmentsQuery.isLoading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-ink-100" />
            ))}
          </div>
        ) : appointmentsQuery.isError ? (
          <div className="p-6">
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-[13px] font-semibold text-red-700">
              Could not load appointments. Please refresh the page.
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-cover-50 text-cover-600">
              <CalendarDays className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-[16px] font-extrabold text-ink-900">
              {view === 'upcoming' ? 'No upcoming appointments' : 'Nothing here yet'}
            </h3>
            <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-ink-500">
              {view === 'upcoming'
                ? 'When you book a consultation it will show up here with the advisor, date and time.'
                : 'Appointments you book will be listed here.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="mt-5 flex h-10 items-center gap-2 rounded-xl bg-cover-900 px-4 text-[12.5px] font-bold text-white hover:bg-cover-800"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Book an appointment
            </button>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-[1.25fr_1fr_1.1fr_1fr_auto] gap-4 border-b border-ink-100 bg-ink-50/60 px-5 py-2.5 text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-ink-400">
                <span>{isStaff ? 'Client' : 'Reference'}</span>
                <span>Advisor</span>
                <span>Date and time</span>
                <span>Coverage</span>
                <span className="text-right">Status / action</span>
              </div>
              {filtered.map((appointment) => (
                <div
                  key={appointment.id}
                  className="grid grid-cols-[1.25fr_1fr_1.1fr_1fr_auto] items-center gap-4 border-b border-ink-100 px-5 py-3.5 last:border-0 hover:bg-cover-50/30"
                >
                  <div className="min-w-0">
                    {isStaff ? (
                      <>
                        <p className="truncate text-[12.5px] font-extrabold text-ink-900">
                          {appointment.firstName} {appointment.lastName}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] text-ink-500">
                          <Mail className="h-3 w-3 shrink-0" />
                          {appointment.email}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-[12.5px] font-extrabold text-ink-900">
                          {bookingReference(appointment.id)}
                        </p>
                        <p className="mt-0.5 text-[10.5px] text-ink-500">{appointment.insuranceType}</p>
                      </>
                    )}
                  </div>

                  <div className="flex min-w-0 items-center gap-2">
                    <AdvisorAvatar
                      name={appointment.advisorName}
                      color={appointment.advisorColor}
                      size={30}
                      className="rounded-lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-bold text-ink-800">
                        {appointment.advisorName}
                      </p>
                      <p className="truncate text-[10px] text-ink-400">{appointment.advisorTitle}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-[11.5px] font-bold text-ink-800">
                      {formatShortDate(appointment.date)}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-ink-500">
                      <Clock3 className="h-3 w-3" />
                      {formatTimeRange(appointment.startTime, appointment.endTime)}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-[11.5px] font-semibold text-ink-700">
                      {appointment.insuranceType}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-ink-400">{appointment.coverageDuration}</p>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <StatusBadge status={appointment.status} />
                    {appointment.status === 'confirmed' && (
                      <>
                        {isStaff && (
                          <button
                            type="button"
                            onClick={() => complete(appointment)}
                            disabled={statusMutation.isPending}
                            title="Mark completed"
                            className="grid h-7 w-7 place-items-center rounded-lg border border-ink-200 text-ink-500 transition-colors hover:border-cover-300 hover:bg-cover-50 hover:text-cover-700 disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => cancel(appointment)}
                          disabled={statusMutation.isPending}
                          title="Cancel appointment"
                          className="grid h-7 w-7 place-items-center rounded-lg border border-ink-200 text-ink-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-ink-100 lg:hidden">
              {filtered.map((appointment) => (
                <div key={appointment.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <AdvisorAvatar
                        name={appointment.advisorName}
                        color={appointment.advisorColor}
                        size={36}
                        className="rounded-xl"
                      />
                      <div>
                        <p className="text-[12.5px] font-extrabold text-ink-900">
                          {appointment.advisorName}
                        </p>
                        <p className="text-[10.5px] text-ink-500">{appointment.advisorTitle}</p>
                      </div>
                    </div>
                    <StatusBadge status={appointment.status} />
                  </div>

                  <div className="mt-3 rounded-xl bg-ink-50/70 p-3 text-[11.5px]">
                    <p className="font-bold text-ink-800">{formatShortDate(appointment.date)}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-ink-500">
                      <Clock3 className="h-3 w-3" />
                      {formatTimeRange(appointment.startTime, appointment.endTime)}
                    </p>
                    <p className="mt-1 text-ink-500">
                      {appointment.insuranceType} - {appointment.coverageDuration}
                    </p>
                    <p className="mt-1 text-ink-500">
                      {appointment.firstName} {appointment.lastName}
                      {isStaff ? ` - ${appointment.email}` : ''}
                    </p>
                  </div>

                  {appointment.status === 'confirmed' && (
                    <div className="mt-2.5 flex gap-2">
                      {isStaff && (
                        <button
                          type="button"
                          onClick={() => complete(appointment)}
                          disabled={statusMutation.isPending}
                          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-ink-200 text-[11px] font-bold text-ink-700 disabled:opacity-40"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Complete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => cancel(appointment)}
                        disabled={statusMutation.isPending}
                        className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-ink-200 text-[11px] font-bold text-ink-600 hover:border-red-200 hover:text-red-600 disabled:opacity-40"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {isStaff && appointments.length > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-ink-400">
          <Users className="h-3.5 w-3.5" />
          Showing {filtered.length} of {appointments.length} appointments.
        </p>
      )}
    </CoverShell>
  );
}
