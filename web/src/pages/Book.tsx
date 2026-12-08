import { useEffect, useMemo, useState, type InputHTMLAttributes } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../components/ui';
import { CoverShell } from '../components/cover/Shell';
import { AdvisorAvatar } from '../components/cover/Brand';
import {
  COVERAGE_DURATIONS,
  INSURANCE_TYPES,
  bookingReference,
  formatLongDate,
  formatShortDate,
  formatTimeRange,
  monthKey,
  monthLabel,
  todayKey,
  type Advisor,
  type Appointment,
  type AvailabilityDay,
} from '../lib/booking';
import { cn } from '../lib/utils';

const STEPS = [
  { number: 1, label: 'Advisor', hint: 'Choose who you speak with' },
  { number: 2, label: 'Date & time', hint: 'Pick a convenient slot' },
  { number: 3, label: 'Information', hint: 'Tell us about you' },
  { number: 4, label: 'Review', hint: 'Confirm the details' },
];

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  zip: '',
  insuranceType: '',
  coverageDuration: '',
};

type BookingForm = typeof EMPTY_FORM;

function shiftMonth(key: string, delta: number) {
  const [year, month] = key.split('-').map(Number);
  return monthKey(new Date(year, month - 1 + delta, 1));
}

function TextField({
  label,
  value,
  onChange,
  error,
  className,
  ...props
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'className'> & { className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-[12px] font-bold text-ink-700">{label}</span>
      <input
        {...props}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-11 w-full rounded-xl border bg-white px-3.5 text-[13.5px] text-ink-900 placeholder:text-ink-400',
          'transition-shadow focus:outline-none focus:ring-4',
          error
            ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10'
            : 'border-ink-200 focus:border-cover-500 focus:ring-cover-500/10'
        )}
      />
      {error && <span className="mt-1 block text-[11px] font-semibold text-red-600">{error}</span>}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder,
  error,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  error?: string;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-[12px] font-bold text-ink-700">{label}</span>
      <span className="relative block">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'h-11 w-full appearance-none rounded-xl border bg-white pl-3.5 pr-10 text-[13.5px]',
            'transition-shadow focus:outline-none focus:ring-4',
            value ? 'text-ink-900' : 'text-ink-400',
            error
              ? 'border-red-300 focus:border-red-400 focus:ring-red-500/10'
              : 'border-ink-200 focus:border-cover-500 focus:ring-cover-500/10'
          )}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      </span>
      {error && <span className="mt-1 block text-[11px] font-semibold text-red-600">{error}</span>}
    </label>
  );
}

function Stepper({
  step,
  maxStep,
  onGo,
}: {
  step: number;
  maxStep: number;
  onGo: (step: number) => void;
}) {
  return (
    <div className="rounded-2xl border border-cover-900/[0.07] bg-white p-2.5 shadow-card sm:p-3">
      <div className="flex items-stretch">
        {STEPS.map((item, index) => {
          const done = step > item.number;
          const active = step === item.number;
          const reachable = item.number <= maxStep;
          return (
            <div key={item.number} className="flex min-w-0 flex-1 items-center">
              <button
                type="button"
                onClick={() => reachable && onGo(item.number)}
                disabled={!reachable}
                className={cn(
                  'flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors sm:px-3',
                  reachable ? 'cursor-pointer hover:bg-cover-50/70' : 'cursor-default',
                  active && 'bg-cover-50'
                )}
              >
                <span
                  className={cn(
                    'grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-extrabold transition-colors',
                    done && 'bg-cover-600 text-white',
                    active && 'bg-cover-900 text-white shadow-sm',
                    !done && !active && 'bg-ink-100 text-ink-400'
                  )}
                >
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : item.number}
                </span>
                <span className="hidden min-w-0 sm:block">
                  <span
                    className={cn(
                      'block truncate text-[12px] font-extrabold',
                      active ? 'text-cover-900' : done ? 'text-ink-700' : 'text-ink-400'
                    )}
                  >
                    {item.label}
                  </span>
                  <span className="mt-0.5 hidden truncate text-[10px] text-ink-400 lg:block">{item.hint}</span>
                </span>
              </button>
              {index < STEPS.length - 1 && (
                <span
                  className={cn(
                    'hidden h-px w-5 shrink-0 sm:block',
                    step > item.number ? 'bg-cover-300' : 'bg-ink-200'
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Book() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(1);
  const [maxStep, setMaxStep] = useState(1);
  const [advisorId, setAdvisorId] = useState<string | null>(null);
  const [month, setMonth] = useState(() => monthKey(new Date()));
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [form, setForm] = useState<BookingForm>({ ...EMPTY_FORM });
  const [errors, setErrors] = useState<Partial<Record<keyof BookingForm, string>>>({});
  const [booking, setBooking] = useState<Appointment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const advisorsQuery = useQuery({
    queryKey: ['advisors'],
    queryFn: () => api.get<{ advisors: Advisor[] }>('/advisors'),
  });

  const availabilityQuery = useQuery({
    queryKey: ['availability', advisorId, month],
    queryFn: () =>
      api.get<{ advisorId: string; month: string; today: string; days: AvailabilityDay[] }>(
        `/availability?advisorId=${encodeURIComponent(advisorId || '')}&month=${month}`
      ),
    enabled: Boolean(advisorId),
  });

  const advisors = advisorsQuery.data?.advisors || [];
  const advisor = advisors.find((a) => a.id === advisorId) || null;
  const dayInfo = availabilityQuery.data?.days.find((d) => d.date === date);
  const slots = dayInfo?.slots || [];

  const currentMonth = monthKey(new Date());
  const maxMonth = useMemo(() => {
    const now = new Date();
    return monthKey(new Date(now.getFullYear(), now.getMonth() + 2, 1));
  }, []);

  const calendarCells = useMemo(() => {
    const [year, monthNumber] = month.split('-').map(Number);
    const firstWeekday = new Date(year, monthNumber - 1, 1).getDay();
    const totalDays = new Date(year, monthNumber, 0).getDate();
    const byDate = new Map((availabilityQuery.data?.days || []).map((d) => [d.date, d]));

    const cells: Array<{ key: string; day?: number; info?: AvailabilityDay } | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= totalDays; day++) {
      const key = `${month}-${String(day).padStart(2, '0')}`;
      cells.push({ key, day, info: byDate.get(key) });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [month, availabilityQuery.data]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const selectAdvisor = (next: Advisor) => {
    if (next.id !== advisorId) {
      setDate(null);
      setTime(null);
    }
    setAdvisorId(next.id);
  };

  const changeMonth = (delta: number) => {
    const next = shiftMonth(month, delta);
    if (next < currentMonth || next > maxMonth) return;
    setMonth(next);
    setDate(null);
    setTime(null);
  };

  const goToStep = (next: number) => {
    setStep(next);
    setMaxStep((current) => Math.max(current, next));
  };

  const validate = () => {
    const next: Partial<Record<keyof BookingForm, string>> = {};
    if (!form.firstName.trim()) next.firstName = 'First name is required';
    if (!form.lastName.trim()) next.lastName = 'Last name is required';
    if (!form.email.trim()) next.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email';
    if (!form.phone.trim()) next.phone = 'Phone number is required';
    if (!form.street.trim()) next.street = 'Street address is required';
    if (!form.city.trim()) next.city = 'City is required';
    if (!form.state.trim()) next.state = 'State is required';
    if (!form.zip.trim()) next.zip = 'Zip code is required';
    if (!form.insuranceType) next.insuranceType = 'Choose a type of insurance';
    if (!form.coverageDuration) next.coverageDuration = 'Choose a coverage duration';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const confirmBooking = async () => {
    if (!advisorId || !date || !time) {
      setSubmitError('Please choose an advisor, date and time first.');
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await api.post<{ appointment: Appointment }>('/appointments', {
        advisorId,
        date,
        startTime: time,
        ...form,
      });
      setBooking(result.appointment);
      setMaxStep(4);
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['availability'] });
      toast.push({
        title: 'Appointment confirmed',
        description: `${formatShortDate(date)} at ${formatTimeRange(time, slots.find((s) => s.start === time)?.end || time)}`,
        tone: 'success',
      });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Could not save your appointment.';
      setSubmitError(message);
      if (err instanceof ApiError && err.status === 409) {
        queryClient.invalidateQueries({ queryKey: ['availability'] });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setStep(1);
    setMaxStep(1);
    setAdvisorId(null);
    setMonth(monthKey(new Date()));
    setDate(null);
    setTime(null);
    setForm({ ...EMPTY_FORM });
    setErrors({});
    setBooking(null);
    setSubmitError('');
  };

  if (booking) {
    return (
      <CoverShell>
        <div className="mx-auto max-w-3xl">
          <div className="overflow-hidden rounded-3xl border border-cover-900/[0.07] bg-white shadow-card">
            <div className="relative border-b border-cover-900/[0.06] bg-gradient-to-br from-cover-50 via-white to-cover-50/40 px-6 py-9 text-center sm:px-10">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-cover-600 via-cover-400 to-cover-600" />
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-cover-600 text-white shadow-[0_16px_36px_-16px_rgba(14,124,102,.9)]">
                <CheckCircle2 className="h-8 w-8" strokeWidth={2.2} />
              </span>
              <p className="mt-5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-cover-600">
                Booking reference {bookingReference(booking.id)}
              </p>
              <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.035em] text-cover-950">
                You are booked in.
              </h1>
              <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-ink-500">
                Your advisor will meet with you at the time below. You can review or cancel this
                appointment any time from your appointments page.
              </p>
            </div>

            <div className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
              <div className="rounded-2xl border border-ink-200/80 p-4">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">Advisor</p>
                <div className="mt-3 flex items-center gap-3">
                  <AdvisorAvatar
                    name={booking.advisorName}
                    color={booking.advisorColor}
                    size={44}
                  />
                  <span>
                    <span className="block text-[14px] font-extrabold text-ink-900">{booking.advisorName}</span>
                    <span className="block text-[11.5px] text-ink-500">{booking.advisorTitle}</span>
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-ink-200/80 p-4">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">When</p>
                <p className="mt-3 text-[14px] font-extrabold text-ink-900">{formatLongDate(booking.date)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[12px] text-ink-500">
                  <Clock3 className="h-3.5 w-3.5" />
                  {formatTimeRange(booking.startTime, booking.endTime)}
                </p>
              </div>

              <div className="rounded-2xl border border-ink-200/80 p-4">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">Client</p>
                <p className="mt-3 text-[14px] font-extrabold text-ink-900">
                  {booking.firstName} {booking.lastName}
                </p>
                <p className="mt-1 text-[12px] text-ink-500">{booking.email}</p>
                <p className="mt-0.5 text-[12px] text-ink-500">{booking.phone}</p>
              </div>

              <div className="rounded-2xl border border-ink-200/80 p-4">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
                  Insurance interest
                </p>
                <p className="mt-3 text-[14px] font-extrabold text-ink-900">{booking.insuranceType}</p>
                <p className="mt-1 text-[12px] text-ink-500">Coverage duration: {booking.coverageDuration}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-ink-200/80 bg-ink-50/50 p-5 sm:flex-row sm:justify-end sm:px-8">
              <button
                type="button"
                onClick={reset}
                className="h-11 rounded-xl border border-ink-200 bg-white px-5 text-[13px] font-bold text-ink-700 transition-colors hover:bg-ink-50"
              >
                Book another appointment
              </button>
              <button
                type="button"
                onClick={() => navigate('/appointments')}
                className="flex h-11 items-center justify-center gap-2 rounded-xl bg-cover-900 px-5 text-[13px] font-bold text-white transition-colors hover:bg-cover-800"
              >
                View my appointments
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </CoverShell>
    );
  }

  return (
    <CoverShell>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-cover-600">
            <Sparkles className="h-3 w-3" />
            New appointment
          </p>
          <h1 className="mt-2 text-[27px] font-extrabold tracking-[-0.035em] text-cover-950 sm:text-[32px]">
            Book an insurance consultation
          </h1>
          <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-ink-500">
            Hello {user?.name.split(' ')[0] || 'there'}. Four short steps and you will have a licensed
            advisor in your calendar.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start rounded-xl border border-cover-900/[0.07] bg-white/80 px-3 py-2 text-[11.5px] font-semibold text-ink-600 sm:self-auto">
          <ShieldCheck className="h-4 w-4 text-cover-600" />
          Free consultation
          <span className="h-1 w-1 rounded-full bg-ink-300" />
          No payment
        </div>
      </div>

      <Stepper step={step} maxStep={maxStep} onGo={goToStep} />

      <div className="mt-5">
        {step === 1 && (
          <div className="rounded-3xl border border-cover-900/[0.07] bg-white p-5 shadow-card sm:p-7">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-[19px] font-extrabold tracking-[-0.025em] text-ink-900">
                  Choose your advisor
                </h2>
                <p className="mt-1 text-[12.5px] text-ink-500">
                  Every advisor below is licensed and rated by real clients.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-ink-400">Step 1 of 4</span>
            </div>

            {advisorsQuery.isLoading ? (
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[300px] animate-pulse rounded-2xl bg-ink-100" />
                ))}
              </div>
            ) : advisorsQuery.isError ? (
              <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-[13px] font-semibold text-red-700">
                Could not load advisors. Please refresh the page.
              </div>
            ) : (
              <div className="mt-6 grid gap-4 md:grid-cols-3">
                {advisors.map((item) => {
                  const selected = item.id === advisorId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectAdvisor(item)}
                      className={cn(
                        'group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-200',
                        selected
                          ? 'border-cover-500 bg-cover-50/50 shadow-[0_0_0_3px_rgba(18,155,127,.1),0_18px_40px_-28px_rgba(10,36,51,.5)]'
                          : 'border-ink-200 bg-white hover:-translate-y-0.5 hover:border-cover-300 hover:shadow-card'
                      )}
                    >
                      {selected && (
                        <span className="absolute right-4 top-4 grid h-6 w-6 place-items-center rounded-full bg-cover-600 text-white">
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                        </span>
                      )}
                      <AdvisorAvatar name={item.name} color={item.color} size={54} />
                      <h3 className="mt-4 text-[16px] font-extrabold tracking-[-0.02em] text-ink-900">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-[11.5px] font-semibold text-cover-700">{item.title}</p>

                      <div className="mt-2.5 flex items-center gap-1.5">
                        <span className="flex items-center gap-0.5">
                          {[0, 1, 2, 3, 4].map((star) => (
                            <Star
                              key={star}
                              className={cn(
                                'h-3 w-3',
                                star < Math.floor(item.rating)
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'fill-ink-200 text-ink-200'
                              )}
                            />
                          ))}
                        </span>
                        <span className="text-[11px] font-bold text-ink-700">{item.rating}</span>
                        <span className="text-[10.5px] text-ink-400">({item.reviews} reviews)</span>
                      </div>

                      <p className="mt-3 min-h-[48px] text-[11.5px] leading-relaxed text-ink-500">{item.bio}</p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {item.specialties.map((specialty) => (
                          <span
                            key={specialty}
                            className="rounded-md bg-cover-50 px-1.5 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.04em] text-cover-700 ring-1 ring-inset ring-cover-100"
                          >
                            {specialty}
                          </span>
                        ))}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-3.5">
                        <span className="flex items-center gap-1 text-[10.5px] font-semibold text-ink-500">
                          <CalendarCheck2 className="h-3.5 w-3.5 text-cover-600" />
                          Available this week
                        </span>
                        <span
                          className={cn(
                            'text-[11px] font-extrabold',
                            selected ? 'text-cover-700' : 'text-ink-400 group-hover:text-cover-600'
                          )}
                        >
                          {selected ? 'Selected' : 'Select'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-ink-100 pt-5">
              <p className="hidden text-[11.5px] text-ink-400 sm:block">
                Not sure who to pick? Any advisor can point you to the right specialist.
              </p>
              <button
                type="button"
                disabled={!advisorId}
                onClick={() => goToStep(2)}
                className="ml-auto flex h-11 items-center gap-2 rounded-xl bg-cover-900 px-5 text-[13px] font-bold text-white transition-colors hover:bg-cover-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Choose date and time
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && advisor && (
          <div className="grid gap-5 lg:grid-cols-[1.05fr_.95fr]">
            <div className="rounded-3xl border border-cover-900/[0.07] bg-white p-5 shadow-card sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[19px] font-extrabold tracking-[-0.025em] text-ink-900">
                    Pick a date
                  </h2>
                  <p className="mt-1 text-[12.5px] text-ink-500">
                    Weekday appointments, {monthLabel(month)}.
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => changeMonth(-1)}
                    disabled={month <= currentMonth}
                    aria-label="Previous month"
                    className="grid h-8 w-8 place-items-center rounded-lg border border-ink-200 text-ink-600 transition-colors hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => changeMonth(1)}
                    disabled={month >= maxMonth}
                    aria-label="Next month"
                    className="grid h-8 w-8 place-items-center rounded-lg border border-ink-200 text-ink-600 transition-colors hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <p className="text-[13px] font-extrabold text-ink-800">{monthLabel(month)}</p>
                <span className="text-[10.5px] font-semibold text-ink-400">Today is {formatShortDate(todayKey())}</span>
              </div>

              <div className="mt-3 grid grid-cols-7 gap-1">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
                  <div
                    key={label}
                    className="pb-1 text-center text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-ink-400"
                  >
                    {label}
                  </div>
                ))}
                {calendarCells.map((cell, index) => {
                  if (!cell || !cell.day) return <div key={`blank-${index}`} />;
                  const info = cell.info;
                  const unavailable = !info || info.closed;
                  const selected = date === cell.key;
                  const isToday = cell.key === todayKey();
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      disabled={unavailable || availabilityQuery.isLoading}
                      onClick={() => {
                        setDate(cell.key);
                        setTime(null);
                      }}
                      aria-label={`${formatLongDate(cell.key)}${unavailable ? ', unavailable' : `, ${info?.availableCount} slots available`}`}
                      className={cn(
                        'relative flex h-10 flex-col items-center justify-center rounded-lg text-[12px] font-bold transition-all sm:h-11',
                        selected && 'bg-cover-900 text-white shadow-sm',
                        !selected && !unavailable && 'text-ink-800 hover:bg-cover-50 hover:text-cover-800',
                        !selected && unavailable && 'cursor-not-allowed text-ink-300',
                        !selected && isToday && !unavailable && 'ring-1 ring-inset ring-cover-300'
                      )}
                    >
                      {cell.day}
                      {!selected && !unavailable && (
                        <span className="mt-0.5 h-1 w-1 rounded-full bg-cover-500" />
                      )}
                      {unavailable && <span className="mt-0.5 h-1 w-1 rounded-full bg-ink-200" />}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-ink-100 pt-3.5 text-[10.5px] font-semibold text-ink-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-cover-500" />
                  Available
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-ink-200" />
                  Unavailable
                </span>
                <span className="ml-auto flex items-center gap-1.5 text-ink-400">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Up to 3 months ahead
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-cover-900/[0.07] bg-white p-5 shadow-card sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[19px] font-extrabold tracking-[-0.025em] text-ink-900">
                    Pick a time
                  </h2>
                  <p className="mt-1 text-[12.5px] text-ink-500">
                    {date ? formatLongDate(date) : 'Choose a date first.'}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-ink-400">Step 2 of 4</span>
              </div>

              {!date ? (
                <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-ink-50/60 px-5 py-12 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-cover-600 shadow-sm">
                    <Clock3 className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-[13px] font-bold text-ink-700">Pick a date to see times</p>
                  <p className="mt-1 max-w-[220px] text-[11.5px] leading-relaxed text-ink-500">
                    Available slots are shown for the date you select.
                  </p>
                </div>
              ) : availabilityQuery.isLoading ? (
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                    <div key={i} className="h-10 animate-pulse rounded-xl bg-ink-100" />
                  ))}
                </div>
              ) : (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {slots.map((slot) => {
                      const selected = time === slot.start;
                      return (
                        <button
                          key={slot.start}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setTime(slot.start)}
                          className={cn(
                            'flex h-10 items-center justify-center gap-1.5 rounded-xl border text-[11.5px] font-bold transition-all',
                            selected &&
                              'border-cover-900 bg-cover-900 text-white shadow-sm',
                            !selected &&
                              slot.available &&
                              'border-ink-200 bg-white text-ink-700 hover:border-cover-400 hover:bg-cover-50 hover:text-cover-800',
                            !slot.available &&
                              'cursor-not-allowed border-ink-100 bg-ink-50 text-ink-300 line-through'
                          )}
                        >
                          <Clock3 className="h-3 w-3" />
                          {formatTimeRange(slot.start, slot.end)}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-[10.5px] text-ink-400">
                    All times are local ({Intl.DateTimeFormat().resolvedOptions().timeZone}). Slots in
                    grey are already taken or unavailable.
                  </p>
                </>
              )}

              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-cover-100 bg-cover-50/60 p-3">
                <AdvisorAvatar name={advisor.name} color={advisor.color} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-extrabold text-ink-900">{advisor.name}</p>
                  <p className="truncate text-[10.5px] text-ink-500">{advisor.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="text-[10.5px] font-extrabold text-cover-700 hover:underline"
                >
                  Change
                </button>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-ink-100 pt-4">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-[12px] font-bold text-ink-600 hover:bg-ink-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  disabled={!date || !time}
                  onClick={() => goToStep(3)}
                  className="flex h-11 items-center gap-2 rounded-xl bg-cover-900 px-5 text-[13px] font-bold text-white transition-colors hover:bg-cover-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="rounded-3xl border border-cover-900/[0.07] bg-white p-5 shadow-card sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[19px] font-extrabold tracking-[-0.025em] text-ink-900">
                  Your information
                </h2>
                <p className="mt-1 text-[12.5px] text-ink-500">
                  Tell your advisor who they will be speaking with.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-ink-400">Step 3 of 4</span>
            </div>

            <div className="mt-6 space-y-6">
              <section>
                <p className="mb-3 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
                  <UserRound className="h-3.5 w-3.5" />
                  Personal details
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    label="First name"
                    placeholder="Alvin"
                    value={form.firstName}
                    onChange={(value) => setForm({ ...form, firstName: value })}
                    error={errors.firstName}
                    autoComplete="given-name"
                  />
                  <TextField
                    label="Last name"
                    placeholder="Abella"
                    value={form.lastName}
                    onChange={(value) => setForm({ ...form, lastName: value })}
                    error={errors.lastName}
                    autoComplete="family-name"
                  />
                  <TextField
                    label="Email"
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(value) => setForm({ ...form, email: value })}
                    error={errors.email}
                    autoComplete="email"
                  />
                  <TextField
                    label="Phone number"
                    type="tel"
                    placeholder="+1 555 010 2200"
                    value={form.phone}
                    onChange={(value) => setForm({ ...form, phone: value })}
                    error={errors.phone}
                    autoComplete="tel"
                  />
                </div>
              </section>

              <section className="border-t border-ink-100 pt-5">
                <p className="mb-3 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
                  <MapPin className="h-3.5 w-3.5" />
                  Address
                </p>
                <div className="grid gap-4 sm:grid-cols-6">
                  <TextField
                    label="Street address"
                    placeholder="12 Mabini Street, Apt 4B"
                    value={form.street}
                    onChange={(value) => setForm({ ...form, street: value })}
                    error={errors.street}
                    autoComplete="street-address"
                    className="sm:col-span-6"
                  />
                  <TextField
                    label="City"
                    placeholder="San Francisco"
                    value={form.city}
                    onChange={(value) => setForm({ ...form, city: value })}
                    error={errors.city}
                    autoComplete="address-level2"
                    className="sm:col-span-3"
                  />
                  <TextField
                    label="State"
                    placeholder="CA"
                    value={form.state}
                    onChange={(value) => setForm({ ...form, state: value })}
                    error={errors.state}
                    autoComplete="address-level1"
                    maxLength={32}
                    className="sm:col-span-1"
                  />
                  <TextField
                    label="Zip code"
                    placeholder="94103"
                    value={form.zip}
                    onChange={(value) => setForm({ ...form, zip: value })}
                    error={errors.zip}
                    autoComplete="postal-code"
                    maxLength={12}
                    className="sm:col-span-2"
                  />
                </div>
              </section>

              <section className="border-t border-ink-100 pt-5">
                <p className="mb-3 flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Coverage
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    label="Type of insurance"
                    value={form.insuranceType}
                    onChange={(value) => setForm({ ...form, insuranceType: value })}
                    options={INSURANCE_TYPES}
                    placeholder="Choose a type of insurance"
                    error={errors.insuranceType}
                  />
                  <SelectField
                    label="Coverage duration"
                    value={form.coverageDuration}
                    onChange={(value) => setForm({ ...form, coverageDuration: value })}
                    options={COVERAGE_DURATIONS}
                    placeholder="Choose a duration"
                    error={errors.coverageDuration}
                  />
                </div>
              </section>
            </div>

            <div className="mt-7 flex items-center justify-between border-t border-ink-100 pt-5">
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="flex h-10 items-center gap-1.5 rounded-xl px-3 text-[12px] font-bold text-ink-600 hover:bg-ink-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validate()) goToStep(4);
                }}
                className="flex h-11 items-center gap-2 rounded-xl bg-cover-900 px-5 text-[13px] font-bold text-white transition-colors hover:bg-cover-800"
              >
                Review appointment
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 4 && advisor && date && time && (
          <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              <section className="rounded-2xl border border-cover-900/[0.07] bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
                    Your advisor
                  </p>
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="text-[11px] font-extrabold text-cover-700 hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="mt-3 flex items-center gap-3.5">
                  <AdvisorAvatar name={advisor.name} color={advisor.color} size={52} />
                  <div>
                    <p className="text-[15px] font-extrabold text-ink-900">{advisor.name}</p>
                    <p className="text-[12px] text-cover-700">{advisor.title}</p>
                    <p className="mt-1 flex items-center gap-1 text-[10.5px] text-ink-500">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {advisor.rating} ({advisor.reviews} reviews)
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-cover-900/[0.07] bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
                    Appointment
                  </p>
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="text-[11px] font-extrabold text-cover-700 hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="mt-3 flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cover-50 text-cover-700">
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-[14px] font-extrabold text-ink-900">{formatLongDate(date)}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-500">
                      <Clock3 className="h-3.5 w-3.5" />
                      {formatTimeRange(time, slots.find((s) => s.start === time)?.end || time)}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-cover-900/[0.07] bg-white p-5 shadow-card">
                <div className="flex items-center justify-between">
                  <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
                    Client details
                  </p>
                  <button
                    type="button"
                    onClick={() => goToStep(3)}
                    className="text-[11px] font-extrabold text-cover-700 hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink-400">Name</p>
                    <p className="text-[12.5px] font-semibold text-ink-800">
                      {form.firstName} {form.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink-400">Email</p>
                    <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-800">
                      <Mail className="h-3 w-3 text-ink-400" />
                      {form.email}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink-400">Phone</p>
                    <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-800">
                      <Phone className="h-3 w-3 text-ink-400" />
                      {form.phone}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink-400">Address</p>
                    <p className="text-[12.5px] font-semibold text-ink-800">
                      {form.street}, {form.city}, {form.state} {form.zip}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-cover-900/[0.07] bg-white p-5 shadow-card">
                <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-ink-400">
                  Insurance interest
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-lg bg-cover-50 px-2.5 py-1.5 text-[11.5px] font-bold text-cover-800 ring-1 ring-inset ring-cover-100">
                    {form.insuranceType}
                  </span>
                  <span className="rounded-lg bg-ink-50 px-2.5 py-1.5 text-[11.5px] font-bold text-ink-700 ring-1 ring-inset ring-ink-200">
                    {form.coverageDuration}
                  </span>
                </div>
              </section>
            </div>

            <div className="lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-3xl border border-cover-900/[0.07] bg-white p-5 shadow-card">
                <h2 className="text-[17px] font-extrabold tracking-[-0.02em] text-ink-900">
                  Ready to book?
                </h2>
                <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
                  Check the details one last time. You can cancel from your appointments page if plans
                  change.
                </p>

                <div className="mt-4 space-y-2.5 rounded-2xl bg-ink-50/70 p-3.5 text-[11.5px]">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-ink-500">Advisor</span>
                    <span className="text-right font-bold text-ink-800">{advisor.name}</span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-ink-500">Date</span>
                    <span className="text-right font-bold text-ink-800">{formatShortDate(date)}</span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-ink-500">Time</span>
                    <span className="text-right font-bold text-ink-800">
                      {formatTimeRange(time, slots.find((s) => s.start === time)?.end || time)}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-ink-500">Coverage</span>
                    <span className="text-right font-bold text-ink-800">{form.insuranceType}</span>
                  </div>
                </div>

                {submitError && (
                  <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-[11.5px] font-semibold text-red-700">
                    {submitError}
                    {submitError.toLowerCase().includes('no longer available') && (
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="mt-1 block font-extrabold underline"
                      >
                        Choose another time
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={confirmBooking}
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-cover-900 text-[13px] font-bold text-white transition-colors hover:bg-cover-800 disabled:opacity-60"
                >
                  {submitting ? 'Confirming...' : 'Confirm appointment'}
                  {!submitting && <CheckCircle2 className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-[11.5px] font-bold text-ink-500 hover:bg-ink-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to information
                </button>

                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10px] text-ink-400">
                  <ShieldCheck className="h-3 w-3" />
                  Your details are only shared with your advisor.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </CoverShell>
  );
}
