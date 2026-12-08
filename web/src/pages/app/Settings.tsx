import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { useWorkspace } from '../../lib/workspace';
import { api } from '../../lib/api';
import { Button, Input, Field, Avatar, useToast, Menu, MenuItem, MenuSeparator, Select } from '../../components/ui';
import { LogOut, ShieldCheck, UserMinus, Trash2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ROLES, ROLE_LABELS, ROLE_COLORS, type Role } from '../../lib/permissions';

export default function Settings() {
  const { user, refresh, logout } = useAuth();
  const { workspace, members, refreshMembers, refreshWorkspaces, isAdmin, canEdit } = useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [title, setTitle] = useState(user?.title || '');
  const [color, setColor] = useState(user?.color || '#6161FF');
  const [wsName, setWsName] = useState(workspace?.name || '');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Role>('member');

  // The workspace arrives asynchronously, so keep the field in sync once it does.
  useEffect(() => {
    if (workspace?.name) setWsName(workspace.name);
  }, [workspace?.id, workspace?.name]);

  const COLORS = ['#6161FF', '#00C875', '#FF642E', '#FDAB3D', '#A25DDC', '#037DA4', '#E2445C', '#00854D'];

  const saveProfile = async () => {
    await api.patch('/auth/me', { name, title, color });
    await refresh();
    toast.push({ title: 'Profile updated', tone: 'success' });
  };

  const saveWorkspace = async () => {
    if (!workspace) return;
    try {
      await api.patch(`/workspaces/${workspace.id}`, { name: wsName });
      await refreshWorkspaces();
      toast.push({ title: 'Workspace updated', tone: 'success' });
    } catch (e: any) {
      toast.push({ title: 'Could not update workspace', description: e.message, tone: 'error' });
    }
  };

  const invite = async () => {
    if (!workspace || !inviteEmail.trim()) return;
    try {
      await api.post(`/workspaces/${workspace.id}/members`, { email: inviteEmail.trim(), role: inviteRole });
      setInviteEmail('');
      await refreshMembers();
      toast.push({ title: 'Member added', description: inviteEmail, tone: 'success' });
    } catch (e: any) {
      toast.push({ title: 'Could not add member', description: e.message, tone: 'error' });
    }
  };

  const changeRole = async (userId: string, role: Role) => {
    if (!workspace) return;
    try {
      await api.patch(`/workspaces/${workspace.id}/members/${userId}`, { role });
      await refreshMembers();
      toast.push({ title: 'Role updated', tone: 'success' });
    } catch (e: any) {
      toast.push({ title: 'Could not change role', description: e.message, tone: 'error' });
    }
  };

  const removeMember = async (userId: string, memberName: string) => {
    if (!workspace) return;
    if (!window.confirm(`Remove ${memberName} from this workspace?`)) return;
    try {
      await api.del(`/workspaces/${workspace.id}/members/${userId}`);
      await refreshMembers();
      toast.push({ title: 'Member removed', description: memberName });
    } catch (e: any) {
      toast.push({ title: 'Could not remove member', description: e.message, tone: 'error' });
    }
  };

  return (
    <div className="mx-auto max-w-[900px] p-5 lg:p-8">
      <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">Settings</h1>
      <p className="mt-1 text-[14px] text-ink-500">Manage your profile and workspace.</p>

      <section className="mt-7 rounded-2xl border border-ink-200 bg-white p-6">
        <h2 className="text-[15px] font-extrabold">Your profile</h2>
        <div className="mt-5 flex items-center gap-4">
          <Avatar name={name || '?'} color={color} size={56} />
          <div>
            <p className="text-[14px] font-bold text-ink-900">{name || 'Unnamed'}</p>
            <p className="text-[13px] text-ink-500">{user?.email}</p>
          </div>
          <span className="ml-auto rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-brand-600">
            {ROLE_LABELS[(workspace?.role as Role) || 'viewer']}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Full name">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Job title">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Product Manager" />
          </Field>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-[13px] font-semibold text-ink-700">Avatar colour</p>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={cn(
                  'h-8 w-8 rounded-full transition-transform',
                  color === c ? 'scale-110 ring-2 ring-offset-2 ring-ink-300' : 'hover:scale-105'
                )}
                style={{ background: c }}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <Button onClick={saveProfile}>Save changes</Button>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-ink-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h2 className="text-[15px] font-extrabold">Workspace</h2>
            <p className="mt-1 text-[13px] text-ink-500">Only workspace admins can change these settings.</p>
          </div>
          {!isAdmin && (
            <span className="rounded-lg bg-ink-100 px-2.5 py-1 text-[11px] font-bold text-ink-500">
              Admin only
            </span>
          )}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Workspace name">
            <Input value={wsName} onChange={(e) => setWsName(e.target.value)} disabled={!isAdmin} />
          </Field>
          <Field label="Plan">
            <div className="flex h-10 items-center rounded-xl border border-ink-200 bg-ink-50 px-3 text-[13px] font-semibold capitalize text-ink-700">
              {workspace?.plan || 'free'}
            </div>
          </Field>
        </div>
        {isAdmin && (
          <div className="mt-4 flex justify-end">
            <Button onClick={saveWorkspace}>Update workspace</Button>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-ink-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h2 className="text-[15px] font-extrabold">Members</h2>
            <p className="mt-1 text-[13px] text-ink-500">
              People with access to {workspace?.name}. Admins manage everything, members can edit
              content, viewers have read only access.
            </p>
          </div>
          {!isAdmin && (
            <span className="rounded-lg bg-ink-100 px-2.5 py-1 text-[11px] font-bold text-ink-500">
              Admin only
            </span>
          )}
        </div>

        <div className="mt-4 space-y-1">
          {members.map((m) => {
            const role = ((m.role as Role) || 'member');
            const isSelf = m.id === user?.id;
            return (
              <div key={m.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-ink-50">
                <Avatar name={m.name} color={m.color} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-bold text-ink-900">
                    {m.name}
                    {isSelf && <span className="ml-1.5 text-[11.5px] font-semibold text-ink-400">(you)</span>}
                  </p>
                  <p className="truncate text-[12.5px] text-ink-500">{m.email}</p>
                </div>

                {isAdmin ? (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={role}
                      onChange={(e) => changeRole(m.id, e.target.value as Role)}
                      className="h-8 rounded-lg border border-ink-200 bg-white px-2 text-[12px] font-bold capitalize text-ink-700 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
                      style={{ color: ROLE_COLORS[role] }}
                      aria-label={`Role for ${m.name}`}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                    {!isSelf && (
                      <button
                        onClick={() => removeMember(m.id, m.name)}
                        className="rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-red-50 hover:text-coral"
                        title={`Remove ${m.name}`}
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  <span
                    className="rounded-md px-2 py-1 text-[10.5px] font-black uppercase"
                    style={{ background: `${ROLE_COLORS[role]}1f`, color: ROLE_COLORS[role] }}
                  >
                    {role}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {isAdmin && (
          <div className="mt-5 flex flex-col gap-2 border-t border-ink-200 pt-5 sm:flex-row">
            <Input
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@company.com"
              onKeyDown={(e) => e.key === 'Enter' && invite()}
            />
            <Select
              value={inviteRole}
              onChange={(v) => setInviteRole(v as Role)}
              className="sm:w-36"
              options={ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))}
            />
            <Button onClick={invite} disabled={!inviteEmail.trim()}>
              Add member
            </Button>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-red-200 bg-red-50/40 p-6">
        <h2 className="text-[15px] font-extrabold text-ink-900">Sign out</h2>
        <p className="mt-1 text-[13px] text-ink-500">
          End your session on this device and return to the marketing site.
        </p>
        <Button
          variant="danger"
          className="mt-4"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
        >
          <LogOut className="h-4 w-4" />
          Log out of Abella
        </Button>
      </section>
    </div>
  );
}
