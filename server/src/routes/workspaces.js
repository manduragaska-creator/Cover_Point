import { Router } from 'express';
import { get, all, run, now, uid } from '../db.js';
import { requireAuth } from '../auth.js';
import { uniqueSlug, logActivity, asyncHandler } from '../util.js';
import { isAdmin } from '../permissions.js';

const router = Router();
router.use(requireAuth);

export async function workspaceForUser(workspaceId, userId) {
  const ws = await get('SELECT * FROM workspaces WHERE id = ?', [workspaceId]);
  if (!ws) return null;
  const member = await get('SELECT * FROM workspace_members WHERE workspace_id = ? AND user_id = ?', [
    workspaceId,
    userId,
  ]);
  if (!member) return null;
  return { ...ws, role: member.role };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const workspaces = await all(
      `SELECT w.*, wm.role,
              (SELECT COUNT(*) FROM boards b WHERE b.workspace_id = w.id) AS board_count,
              (SELECT COUNT(*) FROM workspace_members m WHERE m.workspace_id = w.id) AS member_count
       FROM workspaces w
       JOIN workspace_members wm ON wm.workspace_id = w.id
       WHERE wm.user_id = ?
       ORDER BY w.created_at ASC`,
      [req.user.id]
    );
    res.json({ workspaces });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const name = (req.body?.name || '').trim();
    if (!name) return res.status(400).json({ error: 'Workspace name is required' });
    const id = uid('wsp');
    const ts = now();
    const slug = await uniqueSlug(name);
    await run('INSERT INTO workspaces (id, name, slug, plan, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
      id,
      name,
      slug,
      'free',
      req.user.id,
      ts,
    ]);
    await run('INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)', [
      id,
      req.user.id,
      'admin',
      ts,
    ]);
    await logActivity({ boardId: null, userId: req.user.id, type: 'workspace_created', payload: { name } });
    res.json({ workspace: await get('SELECT * FROM workspaces WHERE id = ?', [id]) });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const ws = await workspaceForUser(req.params.id, req.user.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });
    const [members, boards] = await Promise.all([
      all(
        `SELECT u.id, u.name, u.email, u.color, u.avatar, u.title, wm.role
         FROM workspace_members wm JOIN users u ON u.id = wm.user_id
         WHERE wm.workspace_id = ?`,
        [ws.id]
      ),
      all('SELECT * FROM boards WHERE workspace_id = ? ORDER BY position ASC, created_at ASC', [ws.id]),
    ]);
    res.json({ workspace: ws, members, boards });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const ws = await workspaceForUser(req.params.id, req.user.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });
    if (!isAdmin(ws.role)) {
      return res.status(403).json({ error: 'Only workspace admins can change workspace settings' });
    }
    const { name, plan } = req.body || {};
    if (name) await run('UPDATE workspaces SET name = ? WHERE id = ?', [name, ws.id]);
    if (plan) await run('UPDATE workspaces SET plan = ? WHERE id = ?', [plan, ws.id]);
    res.json({ workspace: await get('SELECT * FROM workspaces WHERE id = ?', [ws.id]) });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const ws = await workspaceForUser(req.params.id, req.user.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });
    if (ws.owner_id !== req.user.id) return res.status(403).json({ error: 'Only the owner can delete a workspace' });
    await run('DELETE FROM workspaces WHERE id = ?', [ws.id]);
    res.json({ ok: true });
  })
);

router.post(
  '/:id/members',
  asyncHandler(async (req, res) => {
    const ws = await workspaceForUser(req.params.id, req.user.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });
    if (!isAdmin(ws.role)) {
      return res.status(403).json({ error: 'Only workspace admins can add members' });
    }
    const { email, role = 'member' } = req.body || {};
    const user = await get('SELECT id, name, email, color FROM users WHERE lower(email) = lower(?)', [
      String(email || ''),
    ]);
    if (!user) return res.status(404).json({ error: 'No user found with that email address' });
    await run(
      'INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (workspace_id, user_id) DO NOTHING',
      [ws.id, user.id, role, now()]
    );
    res.json({ member: user });
  })
);

router.patch(
  '/:id/members/:userId',
  asyncHandler(async (req, res) => {
    const ws = await workspaceForUser(req.params.id, req.user.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });
    if (!isAdmin(ws.role)) {
      return res.status(403).json({ error: 'Only workspace admins can change member roles' });
    }
    const { role } = req.body || {};
    if (!['admin', 'member', 'viewer'].includes(role)) {
      return res.status(400).json({ error: 'Role must be admin, member or viewer' });
    }
    const target = await get('SELECT * FROM workspace_members WHERE workspace_id = ? AND user_id = ?', [
      ws.id,
      req.params.userId,
    ]);
    if (!target) return res.status(404).json({ error: 'Member not found' });
    if (target.role === 'admin' && role !== 'admin') {
      const adminsRow = await get(
        "SELECT COUNT(*) AS c FROM workspace_members WHERE workspace_id = ? AND role = 'admin'",
        [ws.id]
      );
      if ((adminsRow?.c ?? 0) <= 1) {
        return res.status(400).json({ error: 'A workspace must keep at least one admin' });
      }
    }
    await run('UPDATE workspace_members SET role = ? WHERE workspace_id = ? AND user_id = ?', [
      role,
      ws.id,
      req.params.userId,
    ]);
    await logActivity({
      boardId: null,
      userId: req.user.id,
      type: 'role_changed',
      payload: { member: req.params.userId, role },
    });
    const updated = await get('SELECT * FROM workspace_members WHERE workspace_id = ? AND user_id = ?', [
      ws.id,
      req.params.userId,
    ]);
    res.json({ member: updated });
  })
);

router.delete(
  '/:id/members/:userId',
  asyncHandler(async (req, res) => {
    const ws = await workspaceForUser(req.params.id, req.user.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });
    if (!isAdmin(ws.role)) {
      return res.status(403).json({ error: 'Only workspace admins can remove members' });
    }
    if (req.params.userId === ws.owner_id) {
      return res.status(400).json({ error: 'The workspace owner cannot be removed' });
    }
    await run('DELETE FROM workspace_members WHERE workspace_id = ? AND user_id = ?', [ws.id, req.params.userId]);
    res.json({ ok: true });
  })
);

router.get(
  '/:id/activity',
  asyncHandler(async (req, res) => {
    const ws = await workspaceForUser(req.params.id, req.user.id);
    if (!ws) return res.status(404).json({ error: 'Workspace not found' });
    const activity = await all(
      `SELECT a.*, u.name AS user_name, u.color AS user_color, b.name AS board_name, i.name AS item_name
       FROM activities a
       LEFT JOIN users u ON u.id = a.user_id
       LEFT JOIN boards b ON b.id = a.board_id
       LEFT JOIN items i ON i.id = a.item_id
       WHERE a.board_id IN (SELECT id FROM boards WHERE workspace_id = ?)
       ORDER BY a.created_at DESC LIMIT 60`,
      [ws.id]
    );
    res.json({ activity });
  })
);

export default router;
