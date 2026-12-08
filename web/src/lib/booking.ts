export interface Advisor {
  id: string;
  name: string;
  title: string;
  bio: string;
  specialties: string[];
  rating: number;
  reviews: number;
  color: string;
  photo?: string | null;
  position: number;
}

export interface Slot {
  start: string;
  end: string;
  available: boolean;
}

export interface AvailabilityDay {
  date: string;
  dayOfMonth: number;
  weekday: number;
  closed: boolean;
  availableCount: number;
  slots: Slot[];
}

export interface Appointment {
  id: string;
  advisorId: string;
  advisorName: string;
  advisorTitle: string;
  advisorColor: string;
  userId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  insuranceType: string;
  coverageDuration: string;
  notes: string;
  status: 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export const INSURANCE_TYPES = [
  'Health Insurance',
  'Commercial Lines',
  'Property & Casualty',
  'Life Insurance',
  'Auto Insurance',
  'Home Insurance',
];

export const COVERAGE_DURATIONS = ['6 months', '1 year', '2 years', '3 years', '5 years'];

export const ROLE_LABELS: Record<string, string> = {
  client: 'Client',
  underwriter: 'Underwriter',
  admin: 'Administrator',
};

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(month: string): string {
  const [year, m] = month.split('-').map(Number);
  return new Date(year, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatLongDate(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(value: string): string {
  const [hour, minute] = value.split(':').map(Number);
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)} - ${formatTime(end)}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function bookingReference(id: string): string {
  return `CP-${id.replace(/^apt_/, '').slice(-6).toUpperCase()}`;
}

export function isPast(date: string, endTime: string): boolean {
  const d = parseDateKey(date);
  const [hour, minute] = endTime.split(':').map(Number);
  d.setHours(hour, minute, 0, 0);
  return d.getTime() < Date.now();
}

export const STATUS_STYLES: Record<string, string> = {
  confirmed: 'bg-cover-100 text-cover-700 ring-1 ring-inset ring-cover-200',
  completed: 'bg-ink-100 text-ink-600 ring-1 ring-inset ring-ink-200',
  cancelled: 'bg-red-50 text-red-600 ring-1 ring-inset ring-red-200',
};
