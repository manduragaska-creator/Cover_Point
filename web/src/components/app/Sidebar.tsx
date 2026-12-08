import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  CheckSquare,
  LayoutGrid,
  LayoutTemplate,
  Plug,
  BarChart3,
  Plus,
  Star,
  ChevronDown,
  LogOut,
  Settings,
  Sparkles,
  PanelLeftClose,
  PanelLeft,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useWorkspace } from '../../lib/workspace';
import { api } from '../../lib/api';
import { ROLE_COLORS, ROLE_LABELS, type Role } from '../../lib/permissions';
import { useQuery } from '@tanstack/react-query';
import { Avatar, IconButton, Menu, MenuItem, MenuSeparator, Button, useToast } from '../ui';
import { cn } from '../../lib/utils';

const NAV = [
  { to: '/app', label: 'Home', icon: Home, exact: true },
  { to: '/app/my-work', label: 'My work', icon: CheckSquare },
  { to: '/app/boards', label: 'All boards', icon: LayoutGrid },
  { to: '/app/automations', label: 'Automations', icon: Zap },
  { to: '/app/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/app/integrations', label: 'Integrations', icon: Plug },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { user, logout } = useAuth();
  const { workspaces, workspace, switchWorkspace, role } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [creating, setCreating] = useState(false);

  const { data } = useQuery({
    queryKey: ['boards', workspace?.id],
    queryFn: async () => {
      if (!workspace) return { boards: [] };
      const res = await api.get<{ boards: any[] }>(`/boards?workspaceId=${workspace.id}`);
      return res;
    },
    enabled: !!workspace,
  });

  const boards = data?.boards || [];
  const starred = boards.filter((b) => b.starred);
  const recent = boards.filter((b) => !b.starred).slice(0, 6);

  const isActive = (to: string, exact?: boolean) =>
    exact ? location.pathname === to : location.pathname.startsWith(to);

  const createBoard = async () => {
    setCreating(true);
    try {
      const res = await api.post<{ board: any }>('/boards', {
        workspaceId: workspace?.id,
        name: 'Untitled board',
        icon: '🗂️',
      });
      navigate(`/app/boards/${res.board.id}`);
    } catch (e: any) {
      toast.push({ title: 'Could not create board', description: e.message, tone: 'error' });
    } finally {
      setCreating(false);
    }
  };

  return (
    <aside
      className={cn(
        'flex h-full shrink-0 flex-col border-r border-white/[0.06] bg-[#0E0E14] text-white/70 transition-[width] duration-200',
        collapsed ? 'w-[68px]' : 'w-[248px]'
      )}
    >
      {/* workspace switcher */}
      <div className={cn('flex items-center gap-2 px-3 py-3.5', collapsed && 'justify-center px-0')}>
        <Menu
          align="left"
          width="w-64"
          trigger={({ toggle }) => (
            <button
              onClick={toggle}
              className={cn(
                'flex flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-white/[0.06]',
                collapsed && 'flex-none'
              )}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-grape text-[13px] font-black">
                {(workspace?.name || 'A').slice(0, 1).toUpperCase()}
              </span>
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-bold text-white">{workspace?.name || 'Workspace'}</span>
                    <span className="block truncate text-[11px] text-white/40">
                      {workspace?.plan === 'pro' ? 'Pro plan' : 'Free plan'}
                    </span>
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-white/40" />
                </>
              )}
            </button>
          )}
        >
          {(close) => (
            <div>
              <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-white/35">Workspaces</p>
              {workspaces.map((w) => (
                <MenuItem
                  key={w.id}
                  onClick={() => {
                    switchWorkspace(w.id);
                    close();
                  }}
                  icon={
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-500 text-[11px] font-black text-white">
                      {w.name.slice(0, 1).toUpperCase()}
                    </span>
                  }
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate">{w.name}</span>
                    {w.id === workspace?.id && <span className="text-[11px] text-brand-500">✓</span>}
                  </span>
                </MenuItem>
              ))}
              <MenuSeparator />
              <MenuItem
                onClick={async () => {
                  close();
                  const name = window.prompt('New workspace name');
                  if (!name) return;
                  const res = await api.post<{ workspace: any }>('/workspaces', { name });
                  switchWorkspace(res.workspace.id);
                }}
                icon={<Plus className="h-4 w-4" />}
              >
                Add workspace
              </MenuItem>
            </div>
          )}
        </Menu>
      </div>

      {/* nav */}
      <nav className="px-2.5">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to, item.exact);
          return (
            <Link
              key={item.to}
              to={item.to}
              title={collapsed ? item.label : undefined}
              className={cn(
                'mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-semibold transition-colors',
                collapsed && 'justify-center px-0',
                active ? 'bg-white/[0.10] text-white' : 'text-white/55 hover:bg-white/[0.05] hover:text-white/85'
              )}
            >
              <Icon className="h-[17px] w-[17px] shrink-0" />
              {!collapsed && item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mx-3 my-3 h-px bg-white/[0.07]" />

      {/* boards */}
      <div className="app-scroll flex-1 overflow-y-auto px-2.5 pb-3">
        {!collapsed && starred.length > 0 && (
          <>
            <p className="px-3 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wider text-white/30">Favorites</p>
            {starred.map((b) => (
              <BoardLink key={b.id} board={b} collapsed={collapsed} />
            ))}
            <div className="mx-3 my-2.5 h-px bg-white/[0.07]" />
          </>
        )}

        {!collapsed && (
          <p className="px-3 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wider text-white/30">Recent</p>
        )}
        {recent.map((b) => (
          <BoardLink key={b.id} board={b} collapsed={collapsed} />
        ))}

        <button
          onClick={createBoard}
          disabled={creating}
          className={cn(
            'mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-semibold text-white/45 transition-colors hover:bg-white/[0.05] hover:text-white/80',
            collapsed && 'justify-center px-0'
          )}
          title={collapsed ? 'New board' : undefined}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && (creating ? 'Creating...' : 'New board')}
        </button>
      </div>

      {/* user */}
      <div className="border-t border-white/[0.07] p-2.5">
        <Menu
          align="left"
          side="top"
          width="w-60"
          trigger={({ toggle, open }) => (
            <button
              onClick={toggle}
              aria-expanded={open}
              aria-haspopup="menu"
              title="Account menu"
              className={cn(
                'flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/[0.06]',
                open && 'bg-white/[0.10]',
                collapsed && 'justify-center px-0'
              )}
            >
              <Avatar name={user?.name || '?'} color={user?.color} size={30} />
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-white">{user?.name}</span>
                    <span className="block truncate text-[11px] text-white/40">{user?.email}</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-white/40 transition-transform duration-200',
                      open && 'rotate-180'
                    )}
                  />
                </>
              )}
            </button>
          )}
        >
          {(close) => (
            <div>
              <div className="flex items-center gap-2.5 rounded-lg bg-ink-50 px-2.5 py-2">
                <Avatar name={user?.name || '?'} color={user?.color} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold text-ink-900">{user?.name}</span>
                  <span className="block truncate text-[11px] text-ink-500">{user?.email}</span>
                </span>
                <span
                  className="shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-black uppercase"
                  style={{
                    background: `${ROLE_COLORS[role as Role] || '#C4C4C4'}1f`,
                    color: ROLE_COLORS[role as Role] || '#667085',
                  }}
                >
                  {ROLE_LABELS[role as Role] || 'Member'}
                </span>
              </div>
              <MenuSeparator />
              <MenuItem
                onClick={() => {
                  close();
                  navigate('/app/settings');
                }}
                icon={<Settings className="h-4 w-4" />}
              >
                Settings
              </MenuItem>
              <MenuItem
                onClick={() => {
                  close();
                  navigate('/app/automations');
                }}
                icon={<Sparkles className="h-4 w-4" />}
              >
                Automations
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                danger
                onClick={async () => {
                  close();
                  await logout();
                  navigate('/');
                }}
                icon={<LogOut className="h-4 w-4" />}
              >
                Log out
              </MenuItem>
            </div>
          )}
        </Menu>
      </div>

      <button
        onClick={onToggle}
        className="absolute -right-3 top-[76px] hidden h-6 w-6 items-center justify-center rounded-full border border-ink-200 bg-white text-ink-500 shadow-sm hover:text-ink-900 lg:flex"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <PanelLeft className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
      </button>
    </aside>
  );
}

function BoardLink({ board, collapsed }: { board: any; collapsed: boolean }) {
  return (
    <Link
      to={`/app/boards/${board.id}`}
      title={collapsed ? board.name : undefined}
      className={cn(
        'group mb-0.5 flex items-center gap-2.5 rounded-lg px-3 py-[7px] text-[13px] font-medium text-white/55 transition-colors hover:bg-white/[0.05] hover:text-white/90',
        collapsed && 'justify-center px-0'
      )}
    >
      <span className="shrink-0 text-[14px] leading-none">{board.icon}</span>
      {!collapsed && <span className="truncate">{board.name}</span>}
    </Link>
  );
}
