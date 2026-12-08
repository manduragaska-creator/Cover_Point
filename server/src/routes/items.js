import { Router } from 'express';
import { get, all, run, now, uid } from '../db.js';
import { requireAuth } from '../auth.js';
import { writeCell } from '../boardFactory.js';
import { logActivity, notify, asyncHandler } from '../util.js';
import { boardForUser, getItem } from './boards.js';
import { runAutomations } from './automations.js';
import { requireBoardRole, boardIdOf } from '../permissions.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const item = await get('SELECT * FROM items WHERE id = ?', [req.params.id]);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    const board = await boardForUser(item.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Item not found' });

    const [comments, activity, full] = await Promise.all([
      all(
        `SELECT c.*, u.name AS user_name, u.color AS user_color, u.avatar AS user_avatar
         FROM comments c LEFT JOIN users u ON u.id = c.user_id
         WHERE c.item_id = ? ORDER BY c.created_at ASC`,
        [item.id]
      ),
      all(
        `SELECT a.*, u.name AS user_name, u.color AS user_color FROM activities a
         LEFT JOIN users u ON u.id = a.user_id WHERE a.item_id = ? ORDER BY a.created_at DESC`,
        [item.id]
      ),
      getItem(item.id),
    ]);
    res.json({ item: full, comments, activity, board: { id: board.id, name: board.name, color: board.color } });
  })
);

router.patch(
  '/:id',
  requireBoardRole(['admin', 'member'], boardIdOf('items')),
  asyncHandler(async (req, res) => {
    const item = await get('SELECT * FROM items WHERE id = ?', [req.params.id]);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    const board = await boardForUser(item.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Item not found' });

    const { name, groupId, position, color } = req.body || {};
    if (name !== undefined) {
      await run('UPDATE items SET name = ?, updated_at = ? WHERE id = ?', [name, now(), item.id]);
      await logActivity({ boardId: board.id, itemId: item.id, userId: req.user.id, type: 'item_renamed', payload: { name } });
    }
    if (groupId !== undefined) {
      const group = await get('SELECT * FROM groups WHERE id = ? AND board_id = ?', [groupId, board.id]);
      if (group) {
        const maxPos = (await get('SELECT COALESCE(MAX(position), 0) AS p FROM items WHERE group_id = ?', [group.id])).p;
        await run('UPDATE items SET group_id = ?, position = ?, updated_at = ? WHERE id = ?', [
          group.id,
          maxPos + 1000,
          now(),
          item.id,
        ]);
        await logActivity({
          boardId: board.id,
          itemId: item.id,
          userId: req.user.id,
          type: 'item_moved',
          payload: { group: group.name },
        });
      }
    }
    if (position !== undefined) {
      await run('UPDATE items SET position = ?, updated_at = ? WHERE id = ?', [position, now(), item.id]);
    }
    if (color !== undefined) {
      await run('UPDATE items SET color = ?, updated_at = ? WHERE id = ?', [color, now(), item.id]);
    }
    res.json({ item: await getItem(item.id) });
  })
);

router.delete(
  '/:id',
  requireBoardRole(['admin', 'member'], boardIdOf('items')),
  asyncHandler(async (req, res) => {
    const item = await get('SELECT * FROM items WHERE id = ?', [req.params.id]);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    const board = await boardForUser(item.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Item not found' });
    await run('DELETE FROM items WHERE id = ?', [item.id]);
    res.json({ ok: true });
  })
);

router.post(
  '/:id/cells',
  requireBoardRole(['admin', 'member'], boardIdOf('items')),
  asyncHandler(async (req, res) => {
    const item = await get('SELECT * FROM items WHERE id = ?', [req.params.id]);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    const board = await boardForUser(item.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Item not found' });

    const { columnId, value } = req.body || {};
    const column = await get('SELECT * FROM columns WHERE id = ? AND board_id = ?', [columnId, item.board_id]);
    if (!column) return res.status(400).json({ error: 'Column not found on this board' });

    await writeCell(item.id, column.id, value, column.type);
    await logActivity({
      boardId: board.id,
      itemId: item.id,
      userId: req.user.id,
      type: 'cell_updated',
      payload: { column: column.title, value },
    });

    // Fire matching automations (status change, etc.)
    if (column.type === 'status') {
      const label = typeof value === 'string' ? value : value?.title;
      await runAutomations(board.id, {
        type: 'status_change',
        itemId: item.id,
        columnId: column.id,
        value: label,
        userId: req.user.id,
      });
    }

    // notify board members (except the actor) about status / owner changes
    if (column.type === 'status' || column.type === 'person') {
      const members = await all('SELECT user_id FROM board_members WHERE board_id = ? AND user_id != ?', [
        board.id,
        req.user.id,
      ]);
      for (const m of members) {
        await notify({
          userId: m.user_id,
          boardId: board.id,
          itemId: item.id,
          type: column.type === 'status' ? 'status_change' : 'assignment',
          title: `${req.user.name} updated "${item.name}"`,
          body: `${column.title} -> ${typeof value === 'string' ? value : JSON.stringify(value)}`,
        });
      }
    }

    res.json({ item: await getItem(item.id) });
  })
);

router.post(
  '/:id/comments',
  requireBoardRole(['admin', 'member'], boardIdOf('items')),
  asyncHandler(async (req, res) => {
    const item = await get('SELECT * FROM items WHERE id = ?', [req.params.id]);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    const board = await boardForUser(item.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Item not found' });

    const body = (req.body?.body || '').trim();
    if (!body) return res.status(400).json({ error: 'Comment cannot be empty' });

    const id = uid('cmt');
    await run('INSERT INTO comments (id, item_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)', [
      id,
      item.id,
      req.user.id,
      body,
      now(),
    ]);
    await logActivity({
      boardId: board.id,
      itemId: item.id,
      userId: req.user.id,
      type: 'comment_added',
      payload: { body },
    });

    const members = await all('SELECT user_id FROM board_members WHERE board_id = ? AND user_id != ?', [
      board.id,
      req.user.id,
    ]);
    for (const m of members) {
      await notify({
        userId: m.user_id,
        boardId: board.id,
        itemId: item.id,
        type: 'comment',
        title: `${req.user.name} commented on "${item.name}"`,
        body: body.slice(0, 140),
      });
    }

    const comment = await get(
      `SELECT c.*, u.name AS user_name, u.color AS user_color, u.avatar AS user_avatar
       FROM comments c LEFT JOIN users u ON u.id = c.user_id WHERE c.id = ?`,
      [id]
    );
    res.json({ comment });
  })
);

router.delete(
  '/:id/comments/:commentId',
  asyncHandler(async (req, res) => {
    const comment = await get('SELECT * FROM comments WHERE id = ? AND item_id = ?', [
      req.params.commentId,
      req.params.id,
    ]);
    if (!comment) return res.status(404).json({ error: 'Comment not found' });
    if (comment.user_id !== req.user.id) return res.status(403).json({ error: 'You can only delete your own comments' });
    await run('DELETE FROM comments WHERE id = ?', [comment.id]);
    res.json({ ok: true });
  })
);

/* --------------------------- groups / columns CRUD -------------------------- */

export const groupRouter = Router();
groupRouter.use(requireAuth);

groupRouter.patch(
  '/:id',
  requireBoardRole(['admin', 'member'], boardIdOf('groups')),
  asyncHandler(async (req, res) => {
    const group = await get('SELECT * FROM groups WHERE id = ?', [req.params.id]);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    const board = await boardForUser(group.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Group not found' });
    const { name, color, collapsed } = req.body || {};
    if (name !== undefined) await run('UPDATE groups SET name = ? WHERE id = ?', [name, group.id]);
    if (color !== undefined) await run('UPDATE groups SET color = ? WHERE id = ?', [color, group.id]);
    if (collapsed !== undefined) await run('UPDATE groups SET collapsed = ? WHERE id = ?', [collapsed ? 1 : 0, group.id]);
    res.json({ group: await get('SELECT * FROM groups WHERE id = ?', [group.id]) });
  })
);

groupRouter.delete(
  '/:id',
  requireBoardRole(['admin', 'member'], boardIdOf('groups')),
  asyncHandler(async (req, res) => {
    const group = await get('SELECT * FROM groups WHERE id = ?', [req.params.id]);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    const board = await boardForUser(group.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Group not found' });
    await run('DELETE FROM groups WHERE id = ?', [group.id]);
    res.json({ ok: true });
  })
);

export const columnRouter = Router();
columnRouter.use(requireAuth);

columnRouter.patch(
  '/:id',
  requireBoardRole(['admin', 'member'], boardIdOf('columns')),
  asyncHandler(async (req, res) => {
    const column = await get('SELECT * FROM columns WHERE id = ?', [req.params.id]);
    if (!column) return res.status(404).json({ error: 'Column not found' });
    const board = await boardForUser(column.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Column not found' });
    const { title, width, settings, type } = req.body || {};
    if (title !== undefined) await run('UPDATE columns SET title = ? WHERE id = ?', [title, column.id]);
    if (width !== undefined) await run('UPDATE columns SET width = ? WHERE id = ?', [width, column.id]);
    if (type !== undefined) await run('UPDATE columns SET type = ? WHERE id = ?', [type, column.id]);
    if (settings !== undefined) {
      await run('UPDATE columns SET settings = ? WHERE id = ?', [JSON.stringify(settings), column.id]);
    }
    const updated = await get('SELECT * FROM columns WHERE id = ?', [column.id]);
    res.json({ column: { ...updated, settings: settings || JSON.parse(column.settings) } });
  })
);

columnRouter.delete(
  '/:id',
  requireBoardRole(['admin', 'member'], boardIdOf('columns')),
  asyncHandler(async (req, res) => {
    const column = await get('SELECT * FROM columns WHERE id = ?', [req.params.id]);
    if (!column) return res.status(404).json({ error: 'Column not found' });
    const board = await boardForUser(column.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Column not found' });
    await run('DELETE FROM columns WHERE id = ?', [column.id]);
    res.json({ ok: true });
  })
);

export default router;
