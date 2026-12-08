import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { get, run, now, uid } from './db.js';

const SECRET =
  globalThis.Netlify?.env?.get?.('JWT_SECRET') || process.env.JWT_SECRET || 'abella-dev-secret-please-change';
const EXPIRES = '30d';

export function hashPassword(pw) {
  return bcrypt.hashSync(pw, 10);
}

export function comparePassword(pw, hash) {
  return bcrypt.compareSync(pw, hash);
}

export function signToken(user) {
  return jwt.sign({ uid: user.id, email: user.email }, SECRET, { expiresIn: EXPIRES });
}

export function readToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) return header.slice(7);
  if (req.cookies && req.cookies.abella_token) return req.cookies.abella_token;
  return null;
}

/** Attaches req.user when a valid token is present. Never throws. */
export async function attachUser(req, _res, next) {
  const token = readToken(req);
  if (token) {
    try {
      const payload = jwt.verify(token, SECRET);
      const user = await get(
        'SELECT id, email, name, title, color, avatar, role, created_at FROM users WHERE id = ?',
        [payload.uid]
      );
      if (user) req.user = user;
    } catch {
      /* invalid token -> anonymous */
    }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Not authenticated' });
  next();
}

export async function createUser({ email, password, name, title, color, role = 'client' }) {
  const existing = await get('SELECT id FROM users WHERE lower(email) = lower(?)', [email]);
  if (existing) return { error: 'An account with that email already exists' };
  const id = uid('usr');
  await run(
    `INSERT INTO users (id, email, password, name, title, color, avatar, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, email.toLowerCase(), hashPassword(password), name || email.split('@')[0], title || '', color || pickColor(email), null, role, now()]
  );
  const user = await get('SELECT id, email, name, title, color, avatar, role FROM users WHERE id = ?', [id]);
  return { user };
}

const AVATAR_COLORS = ['#6161FF', '#00CA72', '#FF642E', '#FDAB3D', '#A25DDC', '#037DA4', '#E2445C', '#00854D'];
export function pickColor(seed = '') {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
