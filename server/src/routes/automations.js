import { Router } from 'express';
import { get, all, run, now, uid } from '../db.js';
import { requireAuth } from '../auth.js';
import { writeCell } from '../boardFactory.js';
import { logActivity, notify, parseJSON, asyncHandler } from '../util.js';
import { boardForUser } from './boards.js';
import { requireBoardRole, boardIdOf } from '../permissions.js';

const router = Router();
router.use(requireAuth);

/** Normalises a stored automation row into the shape the client expects. */
function hydrate(a) {
  if (!a) return a;
  return {
    ...a,
    trigger: parseJSON(a.trigger, {}),
    conditions: parseJSON(a.conditions, []),
    actions: parseJSON(a.actions, []),
    enabled: !!a.enabled,
  };
}

router.get(
  '/boards/:boardId/automations',
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.boardId, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const rows = await all('SELECT * FROM automations WHERE board_id = ? ORDER BY created_at ASC', [board.id]);
    res.json({ automations: rows.map(hydrate) });
  })
);

router.post(
  '/boards/:boardId/automations',
  requireBoardRole(['admin', 'member'], (req) => req.params.boardId),
  asyncHandler(async (req, res) => {
    const board = await boardForUser(req.params.boardId, req.user.id);
    if (!board) return res.status(404).json({ error: 'Board not found' });
    const { name, trigger, conditions = [], actions = [], enabled = true } = req.body || {};
    if (!name || !name.trim()) return res.status(400).json({ error: 'Automation name is required' });
    const id = uid('aut');
    await run(
      'INSERT INTO automations (id, board_id, name, trigger, conditions, actions, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        id,
        board.id,
        name.trim(),
        JSON.stringify(trigger || {}),
        JSON.stringify(conditions),
        JSON.stringify(actions),
        enabled ? 1 : 0,
        now(),
      ]
    );
    await logActivity({
      boardId: board.id,
      userId: req.user.id,
      type: 'automation_created',
      payload: { name: name.trim() },
    });
    res.json({ automation: hydrate(await get('SELECT * FROM automations WHERE id = ?', [id])) });
  })
);

router.patch(
  '/automations/:id',
  requireBoardRole(['admin', 'member'], boardIdOf('automations')),
  asyncHandler(async (req, res) => {
    const automation = await get('SELECT * FROM automations WHERE id = ?', [req.params.id]);
    if (!automation) return res.status(404).json({ error: 'Automation not found' });
    const board = await boardForUser(automation.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Automation not found' });
    const { name, trigger, conditions, actions, enabled } = req.body || {};
    if (name !== undefined) await run('UPDATE automations SET name = ? WHERE id = ?', [name, automation.id]);
    if (trigger !== undefined) {
      await run('UPDATE automations SET trigger = ? WHERE id = ?', [JSON.stringify(trigger), automation.id]);
    }
    if (conditions !== undefined) {
      await run('UPDATE automations SET conditions = ? WHERE id = ?', [JSON.stringify(conditions), automation.id]);
    }
    if (actions !== undefined) {
      await run('UPDATE automations SET actions = ? WHERE id = ?', [JSON.stringify(actions), automation.id]);
    }
    if (enabled !== undefined) {
      await run('UPDATE automations SET enabled = ? WHERE id = ?', [enabled ? 1 : 0, automation.id]);
    }
    res.json({ automation: hydrate(await get('SELECT * FROM automations WHERE id = ?', [automation.id])) });
  })
);

router.delete(
  '/automations/:id',
  requireBoardRole(['admin', 'member'], boardIdOf('automations')),
  asyncHandler(async (req, res) => {
    const automation = await get('SELECT * FROM automations WHERE id = ?', [req.params.id]);
    if (!automation) return res.status(404).json({ error: 'Automation not found' });
    const board = await boardForUser(automation.board_id, req.user.id);
    if (!board) return res.status(404).json({ error: 'Automation not found' });
    await run('DELETE FROM automations WHERE id = ?', [automation.id]);
    res.json({ ok: true });
  })
);

/**
 * Evaluates the enabled automations of a board against an event.
 * event = { type: 'status_change' | 'item_created', itemId, columnId, value, userId }
 */
export async function runAutomations(boardId, event) {
  const automations = await all('SELECT * FROM automations WHERE board_id = ? AND enabled = 1', [boardId]);
  const item = await get('SELECT * FROM items WHERE id = ?', [event.itemId]);
  if (!item) return [];
  const fired = [];

  for (const auto of automations) {
    const trigger = parseJSON(auto.trigger, {});
    if (!matchesTrigger(trigger, event)) continue;
    const actions = parseJSON(auto.actions, []);
    let executed = false;
    for (const action of actions) {
      if (await applyAction(boardId, item, action, event.userId)) executed = true;
    }
    if (executed) {
      fired.push(auto.name);
      await logActivity({
        boardId,
        itemId: item.id,
        userId: null,
        type: 'automation_triggered',
        payload: { name: auto.name },
      });
    }
  }
  return fired;
}

function matchesTrigger(trigger, event) {
  if (!trigger || !trigger.type) return false;
  switch (trigger.type) {
    case 'status_change':
      return event.type === 'status_change' && trigger.columnId === event.columnId && trigger.value === event.value;
    case 'item_created':
      return event.type === 'item_created';
    case 'item_moved':
      return event.type === 'item_moved';
    default:
      return false;
  }
}

async function applyAction(boardId, item, action) {
  switch (action.type) {
    case 'set_status': {
      const column = await get('SELECT * FROM columns WHERE id = ? AND board_id = ?', [action.columnId, boardId]);
      if (!column) return false;
      await writeCell(item.id, column.id, action.value, 'status');
      return true;
    }
    case 'set_cell': {
      const column = await get('SELECT * FROM columns WHERE id = ? AND board_id = ?', [action.columnId, boardId]);
      if (!column) return false;
      await writeCell(item.id, column.id, action.value, column.type);
      return true;
    }
    case 'assign': {
      const column = await get('SELECT * FROM columns WHERE id = ? AND board_id = ?', [action.columnId, boardId]);
      if (!column) return false;
      const current = await get('SELECT value FROM cells WHERE item_id = ? AND column_id = ?', [item.id, column.id]);
      const existing = current?.value ? JSON.parse(current.value) : [];
      const next = Array.isArray(existing) ? [...existing, action.userId] : [action.userId];
      await writeCell(item.id, column.id, next, 'person');
      return true;
    }
    case 'move_group': {
      const group = await get('SELECT * FROM groups WHERE id = ? AND board_id = ?', [action.groupId, boardId]);
      if (!group) return false;
      const maxPos = (await get('SELECT COALESCE(MAX(position), 0) AS p FROM items WHERE group_id = ?', [group.id])).p;
      await run('UPDATE items SET group_id = ?, position = ?, updated_at = ? WHERE id = ?', [
        group.id,
        maxPos + 1000,
        now(),
        item.id,
      ]);
      return true;
    }
    case 'notify': {
      const members = await all('SELECT user_id FROM board_members WHERE board_id = ?', [boardId]);
      for (const m of members) {
        await notify({
          userId: m.user_id,
          boardId,
          itemId: item.id,
          type: 'automation',
          title: action.title || 'Automation triggered',
          body: action.body || item.name,
        });
      }
      return true;
    }
    default:
      return false;
  }
}

export default router;
