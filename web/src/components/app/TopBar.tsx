import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Search, HelpCircle, Plus, Menu as MenuIcon } from 'lucide-react';
import { api } from '../../lib/api';
import { useWorkspace } from '../../lib/workspace';
import { Button, IconButton, Menu, MenuSeparator } from '../ui';
import { cn, relativeTime } from '../../lib/utils';
import { CommandPalette } from './CommandPalette';

export function TopBar({ onCreateBoard, onOpenNav }: { onCreateBoard: () => void; onOpenNav: () => void }) {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => api.get<{ notifications: any[]; unread: number }>('/notifications'),
    refetchInterval: 30000,
  });

  const unread = data?.unread || 0;

  const markAllRead = async () => {
    await api.post('/notifications/read', {});
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <>
      <header className="flex h-[60px] shrink-0 items-center gap-2 border-b border-ink-200 bg-white px-3 sm:gap-3 lg:px-6">
        <button
          onClick={onOpenNav}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-600 transition-colors hover:bg-ink-100 lg:hidden"
          aria-label="Open navigation"
        >
          <MenuIcon className="h-5 w-5" />
        </button>
        <button
          onClick={() => setPaletteOpen(true)}
          className="group flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-ink-200 bg-ink-50 px-3 text-left transition-colors hover:border-ink-300 hover:bg-white sm:max-w-[420px]"
        >
          <Search className="h-4 w-4 shrink-0 text-ink-400" />
          <span className="hidden flex-1 truncate text-[13.5px] text-ink-400 sm:block">
            Search boards, items and people...
          </span>
          <span className="flex-1 truncate text-[13.5px] text-ink-400 sm:hidden">Search...</span>
          <kbd className="hidden rounded-md border border-ink-200 bg-white px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-400 sm:block">
            ⌘K
          </kbd>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <Button size="sm" onClick={onCreateBoard} className="hidden sm:inline-flex">
            <Plus className="h-4 w-4" />
            New board
          </Button>

          <NotificationBell notifications={data?.notifications || []} unread={unread} onMarkAllRead={markAllRead} />

          <IconButton label="Help" onClick={() => window.open('https://monday.com/helpcenter/', '_blank')}>
            <HelpCircle className="h-[18px] w-[18px]" />
          </IconButton>

          <div className="ml-1 hidden items-center gap-2 border-l border-ink-200 pl-3 sm:flex">
            <span className="text-[13px] font-semibold text-ink-600">{workspace?.name}</span>
          </div>
        </div>
      </header>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}

function NotificationBell({
  notifications,
  unread,
  onMarkAllRead,
}: {
  notifications: any[];
  unread: number;
  onMarkAllRead: () => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return (
    <Menu
      align="right"
      width="w-[380px]"
      trigger={({ toggle, open }) => (
        <button
          onClick={toggle}
          aria-label="Notifications"
          className={cn(
            'relative inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900',
            open && 'bg-ink-100 text-ink-900'
          )}
        >
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[9.5px] font-black text-white">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      )}
    >
      {() => (
        <div className="max-h-[440px] overflow-y-auto app-scroll">
          <div className="flex items-center justify-between px-3 py-2.5">
            <span className="text-[13px] font-bold text-ink-900">Notifications</span>
            <button onClick={onMarkAllRead} className="text-[11.5px] font-bold text-brand-600 hover:underline">
              Mark all read
            </button>
          </div>
          <MenuSeparator />
          {notifications.length === 0 && (
            <p className="px-4 py-10 text-center text-[13px] text-ink-400">You&apos;re all caught up 🎉</p>
          )}
          {notifications.map((n) => (
            <button
              key={n.id}
              onClick={async () => {
                await api.post('/notifications/read', { ids: [n.id] });
                queryClient.invalidateQueries({ queryKey: ['notifications'] });
                if (n.item_id) navigate(`/app/boards/${n.board_id}?item=${n.item_id}`);
                else if (n.board_id) navigate(`/app/boards/${n.board_id}`);
              }}
              className={cn(
                'flex w-full gap-3 px-3 py-3 text-left transition-colors hover:bg-ink-50',
                !n.read && 'bg-brand-50/50'
              )}
            >
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                style={{ background: n.read ? 'transparent' : '#6161FF' }}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-ink-900">{n.title}</span>
                {n.body && <span className="mt-0.5 block text-[12.5px] text-ink-500">{n.body}</span>}
                <span className="mt-1 block text-[11px] text-ink-400">
                  {relativeTime(n.created_at)}
                  {n.board_name ? ` · ${n.board_name}` : ''}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </Menu>
  );
}
