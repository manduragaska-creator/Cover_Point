import { Router } from 'express';
import { get, all, run } from '../db.js';
import { requireAuth } from '../auth.js';
import { asyncHandler } from '../util.js';

const router = Router();
router.use(requireAuth);

/* -------------------------------- dashboard -------------------------------- */

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const workspaceId = req.query.workspaceId;
    const member = await get('SELECT * FROM workspace_members WHERE workspace_id = ? AND user_id = ?', [
      workspaceId,
      req.user.id,
    ]);
    if (!member) return res.status(404).json({ error: 'Workspace not found' });

    const boards = await all('SELECT * FROM boards WHERE workspace_id = ?', [workspaceId]);
    const boardIds = boards.map((b) => b.id);
    if (!boardIds.length) {
      return res.json({
        stats: { boards: 0, items: 0, done: 0, overdue: 0, members: 0 },
        statusBreakdown: [],
        workload: [],
        boardProgress: [],
        activity: [],
        recentItems: [],
      });
    }

    const placeholders = boardIds.map(() => '?').join(',');
    const [itemRows, cellRows, statusColRows, personColRows, dateColumns, users, activity] = await Promise.all([
      all(
        `SELECT i.*, b.name AS board_name, b.color AS board_color FROM items i
         JOIN boards b ON b.id = i.board_id WHERE i.board_id IN (${placeholders})`,
        boardIds
      ),
      all(
        `SELECT c.*, col.type AS column_type, col.title AS column_title, col.board_id AS column_board
         FROM cells c JOIN columns col ON col.id = c.column_id
         WHERE col.board_id IN (${placeholders})`,
        boardIds
      ),
      all(`SELECT * FROM columns WHERE board_id IN (${placeholders}) AND type = 'status'`, boardIds),
      all(`SELECT * FROM columns WHERE board_id IN (${placeholders}) AND type = 'person'`, boardIds),
      all(`SELECT * FROM columns WHERE board_id IN (${placeholders}) AND type = 'date'`, boardIds),
      all(
        `SELECT u.id, u.name, u.color, u.avatar FROM workspace_members wm JOIN users u ON u.id = wm.user_id WHERE wm.workspace_id = ?`,
        [workspaceId]
      ),
      all(
        `SELECT a.*, u.name AS user_name, u.color AS user_color, b.name AS board_name, i.name AS item_name
         FROM activities a
         LEFT JOIN users u ON u.id = a.user_id
         LEFT JOIN boards b ON b.id = a.board_id
         LEFT JOIN items i ON i.id = a.item_id
         WHERE a.board_id IN (${placeholders})
         ORDER BY a.created_at DESC LIMIT 25`,
        boardIds
      ),
    ]);

    const statusColumns = new Map(statusColRows.map((row) => [row.id, row]));
    const personColumns = new Map(personColRows.map((row) => [row.id, row]));
    const dateColByBoard = new Map(dateColumns.map((d) => [d.board_id, d.id]));

    const cellsByItem = new Map();
    for (const row of cellRows) {
      if (!cellsByItem.has(row.item_id)) cellsByItem.set(row.item_id, {});
      cellsByItem.get(row.item_id)[row.column_id] = row.value === null ? null : JSON.parse(row.value);
    }

    const statusCounts = new Map();
    const workload = new Map();
    let done = 0;
    let overdue = 0;
    const today = new Date().toISOString().slice(0, 10);

    for (const item of itemRows) {
      const cells = cellsByItem.get(item.id) || {};
      for (const [colId, col] of statusColumns) {
        if (col.board_id !== item.board_id) continue;
        const v = cells[colId];
        const label = typeof v === 'string' ? v : v?.title;
        if (!label) continue;
        statusCounts.set(label, (statusCounts.get(label) || 0) + 1);
        if (/^(done|complete|completed|closed|won|shipped|live|resolved)/i.test(label)) done += 1;
      }
      for (const [colId, col] of personColumns) {
        if (col.board_id !== item.board_id) continue;
        const v = cells[colId];
        const ids = Array.isArray(v) ? v : v ? [v] : [];
        for (const pid of ids) workload.set(pid, (workload.get(pid) || 0) + 1);
      }
      const dateColId = dateColByBoard.get(item.board_id);
      const dateVal = dateColId ? cells[dateColId] : null;
      if (dateVal && String(dateVal).slice(0, 10) < today && !isDone(item, cells, statusColumns)) overdue += 1;
    }

    const boardProgress = boards.map((b) => {
      const items = itemRows.filter((i) => i.board_id === b.id);
      const bDone = items.filter((i) => isDone(i, cellsByItem.get(i.id) || {}, statusColumns)).length;
      return {
        id: b.id,
        name: b.name,
        icon: b.icon,
        color: b.color,
        total: items.length,
        done: bDone,
        percent: items.length ? Math.round((bDone / items.length) * 100) : 0,
      };
    });

    const recentItems = itemRows
      .slice()
      .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))
      .slice(0, 8)
      .map((i) => ({
        id: i.id,
        name: i.name,
        board_id: i.board_id,
        board_name: i.board_name,
        board_color: i.board_color,
        updated_at: i.updated_at,
      }));

    res.json({
      stats: {
        boards: boards.length,
        items: itemRows.length,
        done,
        overdue,
        members: users.length,
      },
      statusBreakdown: [...statusCounts.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count),
      workload: [...workload.entries()]
        .map(([userId, count]) => {
          const u = users.find((x) => x.id === userId);
          return { userId, count, name: u?.name || 'Unassigned', color: u?.color || '#C4C4C4' };
        })
        .sort((a, b) => b.count - a.count),
      boardProgress,
      activity,
      recentItems,
    });
  })
);

function isDone(item, cells, statusColumns) {
  for (const [colId, col] of statusColumns) {
    if (col.board_id !== item.board_id) continue;
    const v = cells[colId];
    const label = typeof v === 'string' ? v : v?.title;
    if (label && /^(done|complete|completed|closed|won|shipped|live|resolved)/i.test(label)) return true;
  }
  return false;
}

/* ------------------------------ notifications ------------------------------ */

router.get(
  '/notifications',
  asyncHandler(async (req, res) => {
    const notifications = await all(
      `SELECT n.*, b.name AS board_name, b.color AS board_color FROM notifications n
       LEFT JOIN boards b ON b.id = n.board_id
       WHERE n.user_id = ? ORDER BY n.created_at DESC LIMIT 50`,
      [req.user.id]
    );
    const unread = notifications.filter((n) => !n.read).length;
    res.json({ notifications, unread });
  })
);

router.post(
  '/notifications/read',
  asyncHandler(async (req, res) => {
    const ids = req.body?.ids;
    if (Array.isArray(ids) && ids.length) {
      const ph = ids.map(() => '?').join(',');
      await run(`UPDATE notifications SET read = 1 WHERE user_id = ? AND id IN (${ph})`, [req.user.id, ...ids]);
    } else {
      await run('UPDATE notifications SET read = 1 WHERE user_id = ?', [req.user.id]);
    }
    res.json({ ok: true });
  })
);

router.delete(
  '/notifications/:id',
  asyncHandler(async (req, res) => {
    await run('DELETE FROM notifications WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ ok: true });
  })
);

/* -------------------------------- templates ------------------------------- */

router.get(
  '/templates',
  asyncHandler(async (_req, res) => {
    const templates = await all('SELECT id, name, category, description, icon, color, accent FROM templates ORDER BY name ASC');
    res.json({ templates });
  })
);

/* ---------------------------------- search --------------------------------- */

router.get(
  '/search',
  asyncHandler(async (req, res) => {
    const q = String(req.query.q || '').trim();
    const workspaceId = req.query.workspaceId;
    if (!q) return res.json({ boards: [], items: [] });
    const like = `%${q}%`;

    const [boards, items] = await Promise.all([
      all(
        `SELECT b.*,
                (SELECT COUNT(*) FROM items i WHERE i.board_id = b.id) AS item_count,
                (SELECT COUNT(*) FROM groups g WHERE g.board_id = b.id) AS group_count
         FROM boards b JOIN workspace_members wm ON wm.workspace_id = b.workspace_id AND wm.user_id = ?
         WHERE b.workspace_id = ? AND (b.name ILIKE ? OR b.description ILIKE ?) ORDER BY b.updated_at DESC LIMIT 10`,
        [req.user.id, workspaceId, like, like]
      ),
      all(
        `SELECT i.*, b.name AS board_name, b.color AS board_color FROM items i
         JOIN boards b ON b.id = i.board_id
         JOIN workspace_members wm ON wm.workspace_id = b.workspace_id AND wm.user_id = ?
         WHERE b.workspace_id = ? AND (i.name ILIKE ? OR i.id IN (SELECT item_id FROM cells WHERE text ILIKE ?))
         ORDER BY i.updated_at DESC LIMIT 20`,
        [req.user.id, workspaceId, like, like]
      ),
    ]);
    res.json({ boards, items });
  })
);

/* ---------------------------------- people --------------------------------- */

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const workspaceId = req.query.workspaceId;
    const users = await all(
      `SELECT u.id, u.name, u.email, u.color, u.avatar, u.title, wm.role FROM workspace_members wm
       JOIN users u ON u.id = wm.user_id WHERE wm.workspace_id = ?`,
      [workspaceId]
    );
    res.json({ users });
  })
);

export default router;
