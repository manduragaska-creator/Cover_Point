import { get, all, run, now, uid } from './db.js';
import { parseJSON } from './util.js';

/**
 * Creates a board together with its groups, columns and items.
 * `definition` shape:
 * {
 *   groups:  [{ name, color }],
 *   columns: [{ title, type, width, settings }],
 *   items:   [{ group: <index>, name, values: { <columnTitle>: value } }]
 * }
 */
export async function createBoard({
  workspaceId,
  name,
  description = '',
  icon = '🗂️',
  color = '#6161FF',
  type = 'private',
  createdBy,
  definition = null,
  memberIds = [],
}) {
  const boardId = uid('brd');
  const ts = now();

  await run(
    `INSERT INTO boards (id, workspace_id, name, description, icon, color, type, position, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [boardId, workspaceId, name, description, icon, color, type, 0, createdBy, ts, ts]
  );

  await run('INSERT INTO board_members (board_id, user_id, role) VALUES (?, ?, ?)', [boardId, createdBy, 'owner']);
  for (const mid of memberIds) {
    if (mid && mid !== createdBy) {
      await run(
        'INSERT INTO board_members (board_id, user_id, role) VALUES (?, ?, ?) ON CONFLICT (board_id, user_id) DO NOTHING',
        [boardId, mid, 'editor']
      );
    }
  }

  const def = definition || DEFAULT_DEFINITION();
  const groupIds = [];
  const groups = def.groups || [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const gid = uid('grp');
    groupIds.push(gid);
    await run(
      `INSERT INTO groups (id, board_id, name, color, collapsed, position, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)`,
      [gid, boardId, g.name, g.color || color, i, ts]
    );
  }

  const columnIds = {};
  const columns = def.columns || [];
  for (let i = 0; i < columns.length; i++) {
    const c = columns[i];
    const cid = uid('col');
    columnIds[c.title.toLowerCase()] = cid;
    await run(
      `INSERT INTO columns (id, board_id, title, type, settings, width, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [cid, boardId, c.title, c.type || 'text', JSON.stringify(c.settings || {}), c.width || defaultWidth(c.type), i, ts]
    );
  }

  const items = def.items || [];
  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const iid = uid('itm');
    const gid = groupIds[Math.min(item.group || 0, groupIds.length - 1)];
    await run(
      `INSERT INTO items (id, board_id, group_id, name, position, color, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [iid, boardId, gid, item.name, (idx + 1) * 1000, item.color || null, createdBy, ts, ts]
    );
    for (const [key, value] of Object.entries(item.values || {})) {
      const cid = columnIds[key.toLowerCase()];
      if (!cid) continue;
      await writeCell(iid, cid, value, cTypeByTitle(def, key));
    }
  }

  return boardId;
}

function cTypeByTitle(def, title) {
  const col = (def.columns || []).find((c) => c.title.toLowerCase() === title.toLowerCase());
  return col?.type || 'text';
}

export function defaultWidth(type) {
  switch (type) {
    case 'status':
    case 'person':
      return 160;
    case 'date':
      return 130;
    case 'numbers':
      return 120;
    case 'checkbox':
      return 70;
    case 'rating':
      return 130;
    case 'long_text':
      return 240;
    case 'link':
      return 190;
    default:
      return 180;
  }
}

/** Writes a cell value, denormalising a searchable text representation. */
export async function writeCell(itemId, columnId, value, type) {
  const col = type ? null : await get('SELECT type FROM columns WHERE id = ?', [columnId]);
  const columnType = type || col?.type || 'text';
  const stored = value === null || value === undefined || value === '' ? null : JSON.stringify(value);
  const text = textFor(value, columnType);
  await run(
    `INSERT INTO cells (item_id, column_id, value, text) VALUES (?, ?, ?, ?)
     ON CONFLICT(item_id, column_id) DO UPDATE SET value = excluded.value, text = excluded.text`,
    [itemId, columnId, stored, text]
  );
  await run('UPDATE items SET updated_at = ? WHERE id = ?', [now(), itemId]);
}

export function textFor(value, type) {
  if (value === null || value === undefined) return '';
  switch (type) {
    case 'status':
      return typeof value === 'string' ? value : value?.title || '';
    case 'dropdown':
      return typeof value === 'string' ? value : value?.title || '';
    case 'date':
      return String(value);
    case 'numbers':
      return String(value);
    case 'checkbox':
      return value ? 'Yes' : 'No';
    case 'person':
      return Array.isArray(value) ? value.join(',') : String(value);
    case 'rating':
      return String(value);
    case 'link':
      return value?.text || value?.url || '';
    default:
      return typeof value === 'string' ? value : JSON.stringify(value);
  }
}

export async function readBoard(boardId) {
  const board = await get('SELECT * FROM boards WHERE id = ?', [boardId]);
  if (!board) return null;

  const [groups, columnRows, items, cells, members, viewRows] = await Promise.all([
    all('SELECT * FROM groups WHERE board_id = ? ORDER BY position ASC', [boardId]),
    all('SELECT * FROM columns WHERE board_id = ? ORDER BY position ASC', [boardId]),
    all('SELECT * FROM items WHERE board_id = ? ORDER BY position ASC', [boardId]),
    all(`SELECT c.* FROM cells c JOIN items i ON i.id = c.item_id WHERE i.board_id = ?`, [boardId]),
    all(
      `SELECT u.id, u.name, u.email, u.color, u.avatar, u.title, bm.role
       FROM board_members bm JOIN users u ON u.id = bm.user_id WHERE bm.board_id = ?`,
      [boardId]
    ),
    all('SELECT * FROM board_views WHERE board_id = ? ORDER BY position ASC', [boardId]),
  ]);

  const columns = columnRows.map((c) => ({
    ...c,
    settings: parseJSON(c.settings, {}),
  }));
  const views = viewRows.map((v) => ({
    ...v,
    settings: parseJSON(v.settings, {}),
  }));

  const cellMap = {};
  for (const c of cells) {
    cellMap[c.item_id] = cellMap[c.item_id] || {};
    cellMap[c.item_id][c.column_id] = c.value === null ? null : JSON.parse(c.value);
  }

  return {
    ...board,
    groups,
    columns,
    views,
    members,
    items: items.map((i) => ({ ...i, cells: cellMap[i.id] || {} })),
  };
}

export function DEFAULT_DEFINITION() {
  return {
    groups: [
      { name: 'Working on it', color: '#FDAB3D' },
      { name: 'Done', color: '#00CA72' },
    ],
    columns: [
      { title: 'Status', type: 'status', settings: { labels: DEFAULT_STATUS_LABELS } },
      { title: 'Owner', type: 'person' },
      { title: 'Due date', type: 'date' },
    ],
    items: [],
  };
}

export const DEFAULT_STATUS_LABELS = [
  { title: 'Working on it', color: '#FDAB3D' },
  { title: 'Done', color: '#00CA72' },
  { title: 'Stuck', color: '#E2445C' },
  { title: 'Not started', color: '#C4C4C4' },
];
