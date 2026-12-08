import { get } from './db.js';
import { asyncHandler } from './util.js';

export const ROLES = ['admin', 'member', 'viewer'];

export const ROLE_LABELS = {
  admin: 'Admin',
  member: 'Member',
  viewer: 'Viewer',
};

/** Role a user holds inside a workspace, or null if they are not a member. */
export async function workspaceRole(userId, workspaceId) {
  const row = await get('SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ?', [
    workspaceId,
    userId,
  ]);
  return row?.role || null;
}

/** Role a user holds on a board, derived from the parent workspace. */
export async function boardRole(userId, boardId) {
  const board = await get('SELECT workspace_id FROM boards WHERE id = ?', [boardId]);
  if (!board) return null;
  const role = await workspaceRole(userId, board.workspace_id);
  if (!role) return null;
  const owner = await get('SELECT role FROM board_members WHERE board_id = ? AND user_id = ?', [boardId, userId]);
  return { workspaceRole: role, isBoardOwner: owner?.role === 'owner' };
}

/** Admins can manage the workspace, its people and everything inside it. */
export function isAdmin(role) {
  return role === 'admin';
}

/** Members and admins can create and change content. Viewers are read only. */
export function canEdit(role) {
  return role === 'admin' || role === 'member';
}

/**
 * Express guard. Reads the workspace id from the request (body, query or params)
 * and rejects the request when the user's role is not permitted.
 */
export function requireRole(allowed, resolveWorkspaceId) {
  return asyncHandler(async (req, res, next) => {
    const workspaceId = await resolveWorkspaceId(req);
    if (!workspaceId) return res.status(400).json({ error: 'workspaceId is required' });

    const role = await workspaceRole(req.user.id, workspaceId);
    if (!role) return res.status(403).json({ error: 'You do not have access to this workspace' });

    if (!allowed.includes(role)) {
      return res.status(403).json({
        error:
          allowed.includes('admin') && role !== 'admin'
            ? 'Only workspace admins can do that'
            : 'Your role does not allow this action',
        role,
      });
    }

    req.workspaceRole = role;
    next();
  });
}

/**
 * Guard for mutations on a specific board.
 * `resolveBoardId` lets routes that address a child entity (group, column,
 * automation) point the guard at the board that owns it.
 */
export function requireBoardRole(allowed, resolveBoardId) {
  return asyncHandler(async (req, res, next) => {
    const boardId = resolveBoardId
      ? await resolveBoardId(req)
      : req.params.id || req.params.boardId || req.body?.boardId;
    if (!boardId) return res.status(400).json({ error: 'boardId is required' });

    const info = await boardRole(req.user.id, boardId);
    if (!info) return res.status(403).json({ error: 'You do not have access to this board' });

    if (!allowed.includes(info.workspaceRole)) {
      return res.status(403).json({
        error:
          info.workspaceRole === 'viewer'
            ? 'Viewers have read only access'
            : 'Your role does not allow this action',
        role: info.workspaceRole,
      });
    }

    req.workspaceRole = info.workspaceRole;
    req.isBoardOwner = info.isBoardOwner;
    next();
  });
}

const ALLOWED_BOARD_CHILD_TABLES = new Set(['items', 'groups', 'columns', 'automations']);

/** Resolver helpers for routes that address a child of a board. */
export function boardIdOf(table) {
  if (!ALLOWED_BOARD_CHILD_TABLES.has(table)) {
    throw new Error(`Invalid board child table: ${table}`);
  }
  return async (req) => {
    const row = await get(`SELECT board_id FROM ${table} WHERE id = ?`, [req.params.id]);
    return row?.board_id || null;
  };
}
