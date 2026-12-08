import { run, now, uid, get } from './db.js';

/** Wraps an async Express route/middleware so rejected promises reach error middleware. */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function slugify(text = '') {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'workspace'
  );
}

export async function uniqueSlug(name) {
  const base = slugify(name);
  let slug = base;
  let i = 1;
  while (await get('SELECT id FROM workspaces WHERE slug = ?', [slug])) {
    slug = `${base}-${++i}`;
  }
  return slug;
}

/** Records an entry in the board activity feed. */
export async function logActivity({ boardId, itemId = null, userId = null, type, payload = {}, createdAt = null }) {
  await run(
    `INSERT INTO activities (id, board_id, item_id, user_id, type, payload, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [uid('act'), boardId, itemId, userId, type, JSON.stringify(payload), createdAt || now()]
  );
}

export async function notify({ userId, boardId = null, itemId = null, type = 'mention', title, body = '' }) {
  if (!userId) return;
  await run(
    `INSERT INTO notifications (id, user_id, board_id, item_id, type, title, body, read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    [uid('ntf'), userId, boardId, itemId, type, title, body, now()]
  );
}

export function parseJSON(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
