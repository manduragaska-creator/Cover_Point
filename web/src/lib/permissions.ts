export type Role = 'admin' | 'member' | 'viewer';

export const ROLES: Role[] = ['admin', 'member', 'viewer'];

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Admin',
  member: 'Member',
  viewer: 'Viewer',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: 'Full access. Manage people, workspace settings and every board.',
  member: 'Can create and edit boards, items and automations.',
  viewer: 'Read only. Can browse boards and leave updates.',
};

export const ROLE_COLORS: Record<Role, string> = {
  admin: '#6161FF',
  member: '#00C875',
  viewer: '#C4C4C4',
};

export function isAdmin(role?: string | null): boolean {
  return role === 'admin';
}

/** Viewers are read only. Members and admins can change content. */
export function canEdit(role?: string | null): boolean {
  return role === 'admin' || role === 'member';
}

/** The seeded accounts, all sharing the same demo password. */
export const DEMO_ACCOUNTS: { email: string; name: string; role: Role }[] = [
  { email: 'demo@abella.io', name: 'Alvin Kyle Abella', role: 'admin' },
  { email: 'mia@abella.io', name: 'Mia Chen', role: 'admin' },
  { email: 'tom@abella.io', name: 'Tom Bauer', role: 'member' },
  { email: 'sara@abella.io', name: 'Sara Klein', role: 'member' },
  { email: 'leo@abella.io', name: 'Leo Martins', role: 'member' },
  { email: 'nina@abella.io', name: 'Nina Patel', role: 'viewer' },
];

export const DEMO_PASSWORD = 'demo1234';
