import { Router } from 'express';
import { get, all, run, now, uid } from '../db.js';
import { requireAuth } from '../auth.js';
import { asyncHandler } from '../util.js';

const router = Router();
router.use(requireAuth);

/** 7 AM to 5 PM in one-hour appointments. */
export const SLOT_TIMES = [
  ['07:00', '08:00'],
  ['08:00', '09:00'],
  ['09:00', '10:00'],
  ['10:00', '11:00'],
  ['11:00', '12:00'],
  ['12:00', '13:00'],
  ['13:00', '14:00'],
  ['14:00', '15:00'],
  ['15:00', '16:00'],
  ['16:00', '17:00'],
];

const MAX_DAYS_AHEAD = 120;

const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Local "today" so the calendar matches the user's clock, not UTC. */
function todayKey() {
  return dateKey(new Date());
}

function parseDateKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(d.getTime())) return null;
  if (d.getFullYear() !== Number(match[1]) || d.getMonth() !== Number(match[2]) - 1 || d.getDate() !== Number(match[3])) {
    return null;
  }
  return d;
}

function daysBetween(fromKey, toKey) {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  if (!from || !to) return 0;
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A few deterministic closures keep the demo calendar from looking too uniform. */
function dayIsClosed(advisorId, key, d) {
  const weekday = d.getDay();
  if (weekday === 0 || weekday === 6) return true;
  if (key < todayKey()) return true;
  if (daysBetween(todayKey(), key) > MAX_DAYS_AHEAD) return true;
  return hash(`${advisorId}:${key}:closed`) % 11 === 0;
}

function slotIsBlocked(advisorId, key, start) {
  return hash(`${advisorId}:${key}:${start}`) % 100 < 24;
}

function slotHasPassed(key, start) {
  if (key !== todayKey()) return false;
  const [hour, minute] = start.split(':').map(Number);
  const date = parseDateKey(key);
  date.setHours(hour, minute, 0, 0);
  return date.getTime() <= Date.now();
}

async function bookedForMonth(advisorId, month) {
  return all(
    `SELECT date, start_time FROM appointments
     WHERE advisor_id = ? AND date LIKE ? AND status != 'cancelled'`,
    [advisorId, `${month}-%`]
  );
}

/**
 * Slots for one date. A day-level closure or a past date disables every slot.
 * If every slot would be blocked we keep the first one open so the demo never
 * paints an entire weekday as unusable for no visible reason.
 */
function slotsForDate(advisorId, key, booked = []) {
  const d = parseDateKey(key);
  if (!d) return [];

  const closed = dayIsClosed(advisorId, key, d);
  const slots = SLOT_TIMES.map(([start, end]) => {
    const taken = booked.some((row) => row.date === key && row.start_time === start);
    const available = !closed && !taken && !slotIsBlocked(advisorId, key, start) && !slotHasPassed(key, start);
    return { start, end, available };
  });

  if (!closed && slots.length && slots.every((slot) => !slot.available)) {
    const firstOpen = slots.findIndex(
      (slot) => !booked.some((row) => row.date === key && row.start_time === slot.start) && !slotHasPassed(key, slot.start)
    );
    if (firstOpen >= 0) slots[firstOpen].available = true;
  }

  return slots;
}

async function monthDays(advisorId, month) {
  const parsed = /^(\d{4})-(\d{2})$/.exec(String(month || ''));
  if (!parsed) return null;
  const year = Number(parsed[1]);
  const monthIndex = Number(parsed[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return null;

  const booked = await bookedForMonth(advisorId, month);
  const total = new Date(year, monthIndex + 1, 0).getDate();

  return Array.from({ length: total }, (_, i) => {
    const key = `${year}-${pad(monthIndex + 1)}-${pad(i + 1)}`;
    const slots = slotsForDate(advisorId, key, booked);
    const openCount = slots.filter((slot) => slot.available).length;
    return {
      date: key,
      dayOfMonth: i + 1,
      weekday: new Date(year, monthIndex, i + 1).getDay(),
      closed: openCount === 0,
      availableCount: openCount,
      slots,
    };
  });
}

function advisorRow(row) {
  if (!row) return null;
  let specialties = [];
  try {
    specialties = JSON.parse(row.specialties || '[]');
  } catch {
    specialties = [];
  }
  return { ...row, specialties };
}

function publicAppointment(row) {
  if (!row) return null;
  return {
    id: row.id,
    advisorId: row.advisor_id,
    advisorName: row.advisor_name,
    advisorTitle: row.advisor_title,
    advisorColor: row.advisor_color,
    userId: row.user_id,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    street: row.street,
    city: row.city,
    state: row.state,
    zip: row.zip,
    insuranceType: row.insurance_type,
    coverageDuration: row.coverage_duration,
    notes: row.notes,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const APPOINTMENT_SELECT = `
  SELECT a.*, ad.name AS advisor_name, ad.title AS advisor_title, ad.color AS advisor_color
  FROM appointments a
  JOIN advisors ad ON ad.id = a.advisor_id
`;

async function findAppointment(id) {
  return get(`${APPOINTMENT_SELECT} WHERE a.id = ?`, [id]);
}

/* --------------------------------- advisors -------------------------------- */

router.get(
  '/advisors',
  asyncHandler(async (_req, res) => {
    const rows = await all('SELECT * FROM advisors ORDER BY position ASC, name ASC');
    res.json({ advisors: rows.map(advisorRow) });
  })
);

/** GET /api/availability?advisorId=adv_david_chen&month=2026-11 */
router.get(
  '/availability',
  asyncHandler(async (req, res) => {
    const advisorId = String(req.query.advisorId || '');
    const month = String(req.query.month || '');

    const advisor = await get('SELECT id FROM advisors WHERE id = ?', [advisorId]);
    if (!advisor) return res.status(404).json({ error: 'Advisor not found' });

    const days = await monthDays(advisorId, month);
    if (!days) return res.status(400).json({ error: 'month must be in YYYY-MM format' });

    res.json({ advisorId, month, today: todayKey(), days });
  })
);

/* ------------------------------- appointments ------------------------------ */

router.get(
  '/appointments',
  asyncHandler(async (req, res) => {
    const canSeeAll = req.user.role === 'admin' || req.user.role === 'underwriter';
    const rows = canSeeAll
      ? await all(`${APPOINTMENT_SELECT} ORDER BY a.date ASC, a.start_time ASC`)
      : await all(`${APPOINTMENT_SELECT} WHERE a.user_id = ? ORDER BY a.date ASC, a.start_time ASC`, [req.user.id]);

    res.json({ appointments: rows.map(publicAppointment) });
  })
);

router.post(
  '/appointments',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const advisorId = String(body.advisorId || '');
    const date = String(body.date || '');
    const startTime = String(body.startTime || '');
    const required = [
      ['firstName', 'First name'],
      ['lastName', 'Last name'],
      ['email', 'Email'],
      ['phone', 'Phone number'],
      ['street', 'Street address'],
      ['city', 'City'],
      ['state', 'State'],
      ['zip', 'Zip code'],
      ['insuranceType', 'Type of insurance'],
      ['coverageDuration', 'Coverage duration'],
    ];

    if (!advisorId) return res.status(400).json({ error: 'Please choose an advisor' });
    if (!parseDateKey(date)) return res.status(400).json({ error: 'Please choose a valid appointment date' });
    const slot = SLOT_TIMES.find(([start]) => start === startTime);
    if (!slot) return res.status(400).json({ error: 'Please choose a valid appointment time' });

    for (const [field, label] of required) {
      if (!String(body[field] ?? '').trim()) {
        return res.status(400).json({ error: `${label} is required` });
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email).trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const advisor = await get('SELECT id FROM advisors WHERE id = ?', [advisorId]);
    if (!advisor) return res.status(404).json({ error: 'Advisor not found' });

    if (date < todayKey()) return res.status(400).json({ error: 'That date has already passed' });
    if (date > dateKey(new Date(Date.now() + MAX_DAYS_AHEAD * 86400000))) {
      return res.status(400).json({ error: 'Appointments can be booked up to four months ahead' });
    }

    const booked = await bookedForMonth(advisorId, date.slice(0, 7));
    const slots = slotsForDate(advisorId, date, booked);
    const chosen = slots.find((s) => s.start === startTime);
    if (!chosen || !chosen.available) {
      return res.status(409).json({ error: 'That time is no longer available. Please choose another slot.' });
    }

    const conflict = await get(
      `SELECT id FROM appointments WHERE advisor_id = ? AND date = ? AND start_time = ? AND status != 'cancelled'`,
      [advisorId, date, startTime]
    );
    if (conflict) {
      return res.status(409).json({ error: 'That time is no longer available. Please choose another slot.' });
    }

    const ts = now();
    const id = uid('apt');
    await run(
      `INSERT INTO appointments (
         id, advisor_id, user_id, date, start_time, end_time, first_name, last_name, email, phone,
         street, city, state, zip, insurance_type, coverage_duration, notes, status, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?, ?)`,
      [
        id,
        advisorId,
        req.user.id,
        date,
        startTime,
        slot[1],
        String(body.firstName).trim(),
        String(body.lastName).trim(),
        String(body.email).trim(),
        String(body.phone).trim(),
        String(body.street).trim(),
        String(body.city).trim(),
        String(body.state).trim(),
        String(body.zip).trim(),
        String(body.insuranceType).trim(),
        String(body.coverageDuration).trim(),
        String(body.notes ?? '').trim(),
        ts,
        ts,
      ]
    );

    res.status(201).json({ appointment: publicAppointment(await findAppointment(id)) });
  })
);

router.patch(
  '/appointments/:id',
  asyncHandler(async (req, res) => {
    const appointment = await get('SELECT * FROM appointments WHERE id = ?', [req.params.id]);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });

    const isStaff = req.user.role === 'admin' || req.user.role === 'underwriter';
    if (!isStaff && appointment.user_id !== req.user.id) {
      return res.status(403).json({ error: 'You do not have access to this appointment' });
    }

    const status = String(req.body?.status || '');
    if (!['confirmed', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Status must be confirmed, completed or cancelled' });
    }
    if (!isStaff && status !== 'cancelled') {
      return res.status(403).json({ error: 'You can only cancel your own appointment' });
    }

    if (status !== 'cancelled') {
      const conflict = await get(
        `SELECT id FROM appointments
         WHERE advisor_id = ? AND date = ? AND start_time = ? AND status != 'cancelled' AND id != ?`,
        [appointment.advisor_id, appointment.date, appointment.start_time, appointment.id]
      );
      if (conflict) return res.status(409).json({ error: 'Another appointment already holds that slot' });
    }

    await run('UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?', [status, now(), appointment.id]);
    res.json({ appointment: publicAppointment(await findAppointment(appointment.id)) });
  })
);

export default router;
