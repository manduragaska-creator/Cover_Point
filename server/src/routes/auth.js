import { Router } from 'express';
import crypto from 'node:crypto';
import { get, run, now } from '../db.js';
import { createUser, signToken, requireAuth, comparePassword, hashPassword } from '../auth.js';
import { slugify, asyncHandler } from '../util.js';

const router = Router();

/** After this many wrong passwords the account waits out a cooldown. */
const MAX_FAILED_ATTEMPTS = 3;
/** Cooldown length, in seconds. */
const LOCKOUT_SECONDS = 120;
/** How long a password reset code stays valid. */
const RESET_TTL_SECONDS = 600;
/** Wrong reset codes allowed before the code is thrown away. */
const RESET_MAX_ATTEMPTS = 5;

function publicUser(u) {
  return { id: u.id, email: u.email, name: u.name, title: u.title, color: u.color, avatar: u.avatar, role: u.role || 'client' };
}

function setAuthCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.NETLIFY);
  res.cookie('abella_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

const emailKey = (email) => String(email || '').trim().toLowerCase();

async function lockoutInfo(email) {
  const key = emailKey(email);
  if (!key) return { locked: false, retryAfter: 0 };
  const row = await get('SELECT * FROM login_attempts WHERE email = ?', [key]);
  if (!row || !row.locked_until) return { locked: false, retryAfter: 0, failedCount: row?.failed_count || 0 };
  const retryAfter = Math.ceil((Date.parse(row.locked_until) - Date.now()) / 1000);
  if (retryAfter <= 0) {
    // Cooldown finished: give the account a clean slate for the next attempt.
    await run('DELETE FROM login_attempts WHERE email = ?', [key]);
    return { locked: false, retryAfter: 0, failedCount: 0 };
  }
  return { locked: true, retryAfter, failedCount: row.failed_count || 0 };
}

async function recordFailure(email) {
  const key = emailKey(email);
  const ts = now();
  const row = await get('SELECT * FROM login_attempts WHERE email = ?', [key]);
  const failedCount = (row?.failed_count || 0) + 1;

  if (failedCount >= MAX_FAILED_ATTEMPTS) {
    const lockedUntil = new Date(Date.now() + LOCKOUT_SECONDS * 1000).toISOString();
    await run(
      `INSERT INTO login_attempts (email, failed_count, locked_until, updated_at) VALUES (?, 0, ?, ?)
       ON CONFLICT(email) DO UPDATE SET failed_count = 0, locked_until = excluded.locked_until, updated_at = excluded.updated_at`,
      [key, lockedUntil, ts]
    );
    return { locked: true, retryAfter: LOCKOUT_SECONDS, attemptsLeft: 0 };
  }

  await run(
    `INSERT INTO login_attempts (email, failed_count, locked_until, updated_at) VALUES (?, ?, NULL, ?)
     ON CONFLICT(email) DO UPDATE SET failed_count = excluded.failed_count, locked_until = NULL, updated_at = excluded.updated_at`,
    [key, failedCount, ts]
  );
  return { locked: false, retryAfter: 0, attemptsLeft: MAX_FAILED_ATTEMPTS - failedCount };
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { email, password, name } = req.body || {};
    const cleanName = String(name || '').trim();
    const cleanEmail = emailKey(email);

    if (!cleanName) return res.status(400).json({ error: 'Please enter your full name' });
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const { user, error } = await createUser({
      email: cleanEmail,
      password: String(password),
      name: cleanName,
      role: 'client',
    });
    if (error) return res.status(409).json({ error: error });

    const token = signToken(user);
    setAuthCookie(res, token);
    res.status(201).json({ user: publicUser(user), token });
  })
);

/** Lets the sign-in screen show a live cooldown countdown after a reload. */
router.get(
  '/lockout',
  asyncHandler(async (req, res) => {
    const info = await lockoutInfo(req.query.email);
    res.json({ locked: info.locked, retryAfter: info.retryAfter });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    const key = emailKey(email);
    const lock = await lockoutInfo(key);
    if (lock.locked) {
      return res.status(429).json({
        error: `Too many failed attempts. Try again in ${Math.ceil(lock.retryAfter / 60)} minute${lock.retryAfter > 60 ? 's' : ''}.`,
        retryAfter: lock.retryAfter,
      });
    }

    const row = await get('SELECT * FROM users WHERE lower(email) = lower(?)', [key]);
    const valid = Boolean(row) && comparePassword(String(password), row.password);
    if (!valid) {
      const failure = await recordFailure(key);
      if (failure.locked) {
        return res.status(429).json({
          error: 'Too many failed attempts. Try again in 2 minutes.',
          retryAfter: failure.retryAfter,
        });
      }
      return res.status(401).json({
        error: 'Incorrect email or password',
        attemptsLeft: failure.attemptsLeft,
      });
    }

    // Successful sign-in clears the failure counter.
    await run('DELETE FROM login_attempts WHERE email = ?', [key]);
    const token = signToken(row);
    setAuthCookie(res, token);
    res.json({ user: publicUser(row), token });
  })
);

router.post('/logout', (_req, res) => {
  res.clearCookie('abella_token');
  res.json({ ok: true });
});

/* ------------------------------ password reset ----------------------------- */

router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const key = emailKey(req.body?.email);
    if (!key || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const user = await get('SELECT id FROM users WHERE lower(email) = lower(?)', [key]);
    if (!user) {
      return res.status(404).json({ error: 'No CoverPoint account uses that email address' });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + RESET_TTL_SECONDS * 1000).toISOString();
    await run(
      `INSERT INTO password_resets (email, code, expires_at, attempts, created_at) VALUES (?, ?, ?, 0, ?)
       ON CONFLICT(email) DO UPDATE SET
         code = excluded.code, expires_at = excluded.expires_at, attempts = 0, created_at = excluded.created_at`,
      [key, code, expiresAt, now()]
    );

    // Demo shortcut: there is no mail server here, so the code is handed back to the
    // screen which fills it in for you. A real deployment would email it instead.
    res.json({ ok: true, demoCode: code, expiresIn: RESET_TTL_SECONDS });
  })
);

router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const key = emailKey(req.body?.email);
    const code = String(req.body?.code || '').trim();
    const password = String(req.body?.password || '');

    if (!key) return res.status(400).json({ error: 'Please enter your email address' });
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'Enter the 6 digit reset code' });
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const reset = await get('SELECT * FROM password_resets WHERE email = ?', [key]);
    if (!reset) {
      return res.status(400).json({ error: 'Request a new reset code first' });
    }
    if (Date.parse(reset.expires_at) < Date.now()) {
      await run('DELETE FROM password_resets WHERE email = ?', [key]);
      return res.status(400).json({ error: 'That reset code has expired. Request a new one.' });
    }
    if (reset.attempts >= RESET_MAX_ATTEMPTS) {
      await run('DELETE FROM password_resets WHERE email = ?', [key]);
      return res.status(429).json({ error: 'Too many incorrect codes. Request a new one.' });
    }
    if (reset.code !== code) {
      await run('UPDATE password_resets SET attempts = attempts + 1 WHERE email = ?', [key]);
      const left = RESET_MAX_ATTEMPTS - reset.attempts - 1;
      return res.status(400).json({
        error: `That code is not correct. ${left} attempt${left === 1 ? '' : 's'} left.`,
      });
    }

    const user = await get('SELECT id FROM users WHERE lower(email) = lower(?)', [key]);
    if (!user) {
      await run('DELETE FROM password_resets WHERE email = ?', [key]);
      return res.status(400).json({ error: 'Request a new reset code first' });
    }

    await run('UPDATE users SET password = ? WHERE id = ?', [hashPassword(password), user.id]);
    await run('DELETE FROM password_resets WHERE email = ?', [key]);
    // A successful reset also clears any sign-in cooldown.
    await run('DELETE FROM login_attempts WHERE email = ?', [key]);
    res.json({ ok: true });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, title, color, avatar } = req.body || {};
    if (name) await run('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);
    if (title !== undefined) await run('UPDATE users SET title = ? WHERE id = ?', [title, req.user.id]);
    if (color) await run('UPDATE users SET color = ? WHERE id = ?', [color, req.user.id]);
    if (avatar !== undefined) await run('UPDATE users SET avatar = ? WHERE id = ?', [avatar, req.user.id]);
    const updated = await get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    res.json({ user: publicUser(updated) });
  })
);

export default router;
export { publicUser, setAuthCookie, slugify };
