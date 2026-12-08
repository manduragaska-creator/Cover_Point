import { Router } from 'express';
import { get, all, run, now, uid } from '../db.js';
import { requireAuth } from '../auth.js';
import { createBoard, readBoard, writeCell, DEFAULT_STATUS_LABELS } from '../boardFactory.js';
import { logActivity, parseJSON, asyncHandler } from '../util.js';
import { runAutomations } from './automations.js';
import { requireBoardRole, requireRole, boardRole } from '../permissions.js';

const router = Router();
router.use(requireAuth);

export async function boardForUser(boardId, userId) {
  const board = await get('SELECT * FROM boards WHERE id = ?', [boardId]);
  if (!board) return null;
  const member = await get('SELECT * FROM board_members WHERE board_id = ? AND user_id = ?', [boardId, userId]);
  if (!member) return null;
  return { ...board, role: member.role };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const workspaceId = req.query.workspaceId;
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });
    const boards = await all(
      `SELECT b.*,
              (SELECT COUNT(*) FROM items i WHERE i.board_id = b.id) AS item_count,
              (SELECT COUNT(*) FROM groups g WHERE g.board_id = b.id) AS group_count,
              (SELECT COUNT(*) FROM board_stars s WHERE s.board_id = b.id AND s.user_id = ?) AS starred
       FROM boards b
       JOIN workspace_members wm ON wm.workspace_id = b.workspace_id AND wm.user_id = ?
       WHERE b.workspace_id = ?
       ORDER BY b.position ASC, b.created_at DESC`,
      [req.user.id, req.user.id, workspaceId]
    );
    if (req.query.full === '1') {
      const fullBoards = await Promise.all(boards.map((b) => readBoard(b.id)));
      return res.json({ boards: fullBoards });
    }
    res.json({ boards });
  })
);

router.get(
  '/recent',
  asyncHandler(async (req, res) => {
    const boards = await all(
      `SELECT b.*, b.updated_at AS last_updated
       FROM boards b
       JOIN board_members bm ON bm.board_id = b.id AND bm.user_id = ?
       ORDER BY b.updated_at DESC LIMIT 8`,
      [req.user.id]
    );
    res.json({ boards });
  })
);

router.post(
  '/',
  requireRole(['admin', 'member'], (req) => req.body?.workspaceId),
  asyncHandler(async (req, res) => {
    const { workspaceId, name, description = '', icon = '🗂️', color = '#6161FF', templateId, definition } =
      req.body || {};
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });
    if (!name || !name.trim()) return res.status(400).json({ error: 'Board name is required' });

    let def = definition || null;
    if (templateId) {
      const tpl = await get('SELECT * FROM templates WHERE id = ?', [templateId]);
      if (tpl) def = parseJSON(tpl.definition, null);
    }

    const memberRows = await all('SELECT user_id FROM workspace_members WHERE workspace_id = ?', [workspaceId]);
    const memberIds = memberRows.map((m) => m.user_id);
    const boardId = await createBoard({
      workspaceId,
      name: name.trim(),
      description,
      icon,
      color,
      createdBy: req.user.id,
      definition: def,
      memberIds,
    });

    await logActivity({ boardId, userId: req.user.id, type: 'board_created', payload: { name: name.trim() } });
    res.json({ board: await readBoard(boardId) });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    res.json({ board: await readBoard(board.id) });
  })
);

router.patch(
  '/:id',
  requireBoardRole(['admin', 'member']),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const { name, description, icon, color, type } = req.body || {};
    if (name !== undefined) await run('UPDATE boards SET name = ? WHERE id = ?', [name, board.id]);
    if (description !== undefined) await run('UPDATE boards SET description = ? WHERE id = ?', [description, board.id]);
    if (icon !== undefined) await run('UPDATE boards SET icon = ? WHERE id = ?', [icon, board.id]);
    if (color !== undefined) await run('UPDATE boards SET color = ? WHERE id = ?', [color, board.id]);
    if (type !== undefined) await run('UPDATE boards SET type = ? WHERE id = ?', [type, board.id]);
    await run('UPDATE boards SET updated_at = ? WHERE id = ?', [now(), board.id]);
    res.json({ board: await readBoard(board.id) });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const info = await boardRole(req.user.id, board.id);
    if (!info || (info.workspaceRole !== 'admin' && !info.isBoardOwner)) {
      return res.status(403).json({ error: 'Only workspace admins or the board owner can delete a board' });
    }
    await run('DELETE FROM boards WHERE id = ?', [board.id]);
    res.json({ ok: true });
  })
);

router.post(
  '/:id/duplicate',
  requireBoardRole(['admin', 'member']),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const full = await readBoard(board.id);
    const definition = {
      groups: full.groups.map((g) => ({ name: g.name, color: g.color })),
      columns: full.columns.map((c) => ({ title: c.title, type: c.type, width: c.width, settings: c.settings })),
      items: full.items.map((i) => ({
        group: full.groups.findIndex((g) => g.id === i.group_id),
        name: i.name,
        values: Object.fromEntries(
          full.columns
            .filter((c) => i.cells[c.id] !== undefined && i.cells[c.id] !== null)
            .map((c) => [c.title, i.cells[c.id]])
        ),
      })),
    };
    const newId = await createBoard({
      workspaceId: board.workspace_id,
      name: `${board.name} (copy)`,
      description: board.description,
      icon: board.icon,
      color: board.color,
      createdBy: req.user.id,
      definition,
    });
    res.json({ board: await readBoard(newId) });
  })
);

router.post(
  '/:id/star',
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const existing = await get('SELECT * FROM board_stars WHERE board_id = ? AND user_id = ?', [board.id, req.user.id]);
    if (existing) {
      await run('DELETE FROM board_stars WHERE board_id = ? AND user_id = ?', [board.id, req.user.id]);
      return res.json({ starred: false });
    }
    await run('INSERT INTO board_stars (board_id, user_id, created_at) VALUES (?, ?, ?)', [board.id, req.user.id, now()]);
    res.json({ starred: true });
  })
);

router.get(
  '/:id/activity',
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const activity = await all(
      `SELECT a.*, u.name AS user_name, u.color AS user_color, i.name AS item_name
       FROM activities a
       LEFT JOIN users u ON u.id = a.user_id
       LEFT JOIN items i ON i.id = a.item_id
       WHERE a.board_id = ? ORDER BY a.created_at DESC LIMIT 100`,
      [board.id]
    );
    res.json({ activity });
  })
);

/* ---------------------------------- groups --------------------------------- */

router.post(
  '/:id/groups',
  requireBoardRole(['admin', 'member']),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const { name, color } = req.body || {};
    if (!name || !name.trim()) return res.status(400).json({ error: 'Group name is required' });
    const maxPos = (await get('SELECT COALESCE(MAX(position), -1) AS p FROM groups WHERE board_id = ?', [board.id])).p;
    const id = uid('grp');
    await run(
      'INSERT INTO groups (id, board_id, name, color, collapsed, position, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)',
      [id, board.id, name.trim(), color || board.color, maxPos + 1, now()]
    );
    await logActivity({ boardId: board.id, userId: req.user.id, type: 'group_created', payload: { name: name.trim() } });
    res.json({ group: await get('SELECT * FROM groups WHERE id = ?', [id]) });
  })
);

router.post(
  '/:id/groups/reorder',
  requireBoardRole(['admin', 'member']),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const ids = req.body?.ids || [];
    for (let idx = 0; idx < ids.length; idx++) {
      await run('UPDATE groups SET position = ? WHERE id = ? AND board_id = ?', [idx, ids[idx], board.id]);
    }
    res.json({ ok: true });
  })
);

/* --------------------------------- columns --------------------------------- */

router.post(
  '/:id/columns',
  requireBoardRole(['admin', 'member']),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const { title, type = 'text', settings = {}, width } = req.body || {};
    if (!title || !title.trim()) return res.status(400).json({ error: 'Column title is required' });
    const maxPos = (await get('SELECT COALESCE(MAX(position), -1) AS p FROM columns WHERE board_id = ?', [board.id])).p;
    const id = uid('col');
    const finalSettings =
      type === 'status' && !settings.labels ? { labels: DEFAULT_STATUS_LABELS } : settings;
    await run(
      'INSERT INTO columns (id, board_id, title, type, settings, width, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, board.id, title.trim(), type, JSON.stringify(finalSettings), width || 180, maxPos + 1, now()]
    );
    await logActivity({
      boardId: board.id,
      userId: req.user.id,
      type: 'column_created',
      payload: { title: title.trim() },
    });
    const created = await get('SELECT * FROM columns WHERE id = ?', [id]);
    res.json({ column: { ...created, settings: finalSettings } });
  })
);

router.post(
  '/:id/columns/reorder',
  requireBoardRole(['admin', 'member']),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const ids = req.body?.ids || [];
    for (let idx = 0; idx < ids.length; idx++) {
      await run('UPDATE columns SET position = ? WHERE id = ? AND board_id = ?', [idx, ids[idx], board.id]);
    }
    res.json({ ok: true });
  })
);

/* ---------------------------------- views ---------------------------------- */

router.post(
  '/:id/views',
  requireBoardRole(['admin', 'member']),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const { name, type = 'table', settings = {} } = req.body || {};
    const maxPos = (await get('SELECT COALESCE(MAX(position), -1) AS p FROM board_views WHERE board_id = ?', [board.id])).p;
    const id = uid('viw');
    await run(
      'INSERT INTO board_views (id, board_id, name, type, settings, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, board.id, name || 'View', type, JSON.stringify(settings), maxPos + 1, now()]
    );
    const created = await get('SELECT * FROM board_views WHERE id = ?', [id]);
    res.json({ view: { ...created, settings } });
  })
);

router.delete(
  '/:id/views/:viewId',
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    await run('DELETE FROM board_views WHERE id = ? AND board_id = ?', [req.params.viewId, board.id]);
    res.json({ ok: true });
  })
);

/* ---------------------------------- items ---------------------------------- */

router.post(
  '/:id/items',
  requireBoardRole(['admin', 'member']),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const { groupId, name, position, values = {} } = req.body || {};
    const group = groupId
      ? await get('SELECT * FROM groups WHERE id = ? AND board_id = ?', [groupId, board.id])
      : await get('SELECT * FROM groups WHERE board_id = ? ORDER BY position LIMIT 1', [board.id]);
    if (!group) return res.status(400).json({ error: 'Board has no groups yet' });

    const id = uid('itm');
    const ts = now();
    const pos =
      position ??
      (await get('SELECT COALESCE(MAX(position), 0) AS p FROM items WHERE group_id = ?', [group.id])).p + 1000;
    await run(
      'INSERT INTO items (id, board_id, group_id, name, position, color, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, board.id, group.id, (name || 'New item').trim(), pos, null, req.user.id, ts, ts]
    );
    for (const [colId, value] of Object.entries(values)) {
      const col = await get('SELECT * FROM columns WHERE id = ? AND board_id = ?', [colId, board.id]);
      if (col) await writeCell(id, col.id, value, col.type);
    }
    await logActivity({
      boardId: board.id,
      itemId: id,
      userId: req.user.id,
      type: 'item_created',
      payload: { name: (name || 'New item').trim() },
    });
    await runAutomations(board.id, { type: 'item_created', itemId: id, userId: req.user.id });
    res.json({ item: await getItem(id) });
  })
);

export async function getItem(itemId) {
  const item = await get('SELECT * FROM items WHERE id = ?', [itemId]);
  if (!item) return null;
  const cells = await all('SELECT * FROM cells WHERE item_id = ?', [itemId]);
  const cellMap = {};
  for (const c of cells) cellMap[c.column_id] = c.value === null ? null : JSON.parse(c.value);
  return { ...item, cells: cellMap };
}

export default router;
