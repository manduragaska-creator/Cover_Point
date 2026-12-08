import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  X,
  Send,
  Trash2,
  ChevronDown,
  History,
  MessageSquare,
  Activity as ActivityIcon,
} from 'lucide-react';
import { api } from '../../lib/api';
import { Button, Avatar, IconButton, useToast, Spinner } from '../ui';
import { CellDisplay, CellEditor } from './Cells';
import { cn, formatDateTime, relativeTime } from '../../lib/utils';
import type { Board, Item } from '../../lib/types';

const ACTIVITY_LABELS: Record<string, string> = {
  item_created: 'created this item',
  item_renamed: 'renamed this item',
  item_moved: 'moved this item',
  cell_updated: 'updated a cell',
  comment_added: 'commented',
  group_created: 'added a group',
  column_created: 'added a column',
  board_created: 'created the board',
  automation_created: 'created an automation',
  automation_triggered: 'ran an automation',
  workspace_created: 'created the workspace',
};

export function ItemDrawer({
  item,
  board,
  onClose,
  onDelete,
  readOnly = false,
}: {
  item: Item | null;
  board: Board;
  onClose: () => void;
  onDelete: (id: string) => void;
  readOnly?: boolean;
}) {
  const [tab, setTab] = useState<'updates' | 'activity'>('updates');
  const [body, setBody] = useState('');
  const [editing, setEditing] = useState<{ columnId: string; anchor: HTMLElement } | null>(null);
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['item', item?.id],
    queryFn: () => api.get<any>(`/items/${item!.id}`),
    enabled: !!item,
  });

  useEffect(() => {
    setBody('');
    setTab('updates');
    setEditing(null);
  }, [item?.id]);

  const itemId = item?.id;

  const commentMutation = useMutation({
    mutationFn: (text: string) => api.post(`/items/${itemId}/comments`, { body: text }),
    onSuccess: () => {
      setBody('');
      queryClient.invalidateQueries({ queryKey: ['item', itemId] });
      queryClient.invalidateQueries({ queryKey: ['board', board.id] });
    },
    onError: (e: any) => toast.push({ title: 'Could not post comment', description: e.message, tone: 'error' }),
  });

  const cellMutation = useMutation({
    mutationFn: ({ columnId, value }: { columnId: string; value: any }) =>
      api.post(`/items/${itemId}/cells`, { columnId, value }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['item', itemId] });
      queryClient.invalidateQueries({ queryKey: ['board', board.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const renameMutation = useMutation({
    mutationFn: (name: string) => api.patch(`/items/${itemId}`, { name }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['item', itemId] });
      queryClient.invalidateQueries({ queryKey: ['board', board.id] });
    },
  });

  if (!item) return null;

  const comments = data?.comments || [];
  const activity = data?.activity || [];
  const live = data?.item || item;
  const group = board.groups.find((g) => g.id === live.group_id);

  return (
    <>
      <div className="fixed inset-0 z-[90] bg-ink-900/20 animate-fade-in" onClick={onClose} />
      <aside className="fixed right-0 top-0 z-[95] flex h-full w-full max-w-[560px] animate-slide-up flex-col bg-white shadow-modal">
        {/* header */}
        <div className="flex items-start gap-3 border-b border-ink-200 px-5 py-4">
          <button
            onClick={onClose}
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-100 hover:text-ink-900"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <input
              defaultValue={live.name}
              readOnly={readOnly}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (!readOnly && v && v !== live.name) renameMutation.mutate(v);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
              }}
              className={cn(
                'w-full bg-transparent text-[17px] font-bold text-ink-900 outline-none',
                !readOnly && 'focus:text-brand-600'
              )}
            />
            <div className="mt-1 flex items-center gap-2 text-[12.5px] text-ink-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: group?.color || '#6161FF' }} />
                {group?.name || 'Group'}
              </span>
              <span>·</span>
              <span>{board.name}</span>
            </div>
          </div>
          <IconButton
            label="Delete item"
            onClick={() => {
              if (readOnly) return;
              if (window.confirm(`Delete "${live.name}"? This cannot be undone.`)) {
                onDelete(live.id);
                onClose();
              }
            }}
            className={cn(readOnly && 'pointer-events-none opacity-0')}
          >
            <Trash2 className="h-4 w-4 text-ink-400 hover:text-coral" />
          </IconButton>
        </div>

        {/* details */}
        <div className="border-b border-ink-200 px-5 py-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-ink-400">Details</p>
          <div className="space-y-1">
            {board.columns.map((col) => {
              const value = live.cells?.[col.id];
              const isEditing = editing?.columnId === col.id;
              return (
                <div key={col.id} className="flex items-center gap-3 rounded-lg py-1">
                  <span className="w-28 shrink-0 truncate text-[12.5px] font-semibold text-ink-500">{col.title}</span>
                  <button
                    onClick={(e) => {
                      if (readOnly) return;
                      setEditing({ columnId: col.id, anchor: e.currentTarget });
                    }}
                    className={cn(
                      'flex min-h-8 flex-1 items-center rounded-lg px-2 py-1 text-left transition-colors hover:bg-ink-50',
                      isEditing && 'bg-ink-100 ring-2 ring-brand-400'
                    )}
                  >
                    <CellDisplay column={col} value={value} members={board.members} />
                  </button>
                  {isEditing && (
                    <CellEditor
                      column={col}
                      value={value}
                      members={board.members}
                      anchor={editing!.anchor}
                      onClose={() => setEditing(null)}
                      onChange={(v) => cellMutation.mutate({ columnId: col.id, value: v })}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* tabs */}
        <div className="flex items-center gap-1 border-b border-ink-200 px-5 py-2.5">
          {(
            [
              ['updates', 'Updates', MessageSquare],
              ['activity', 'Activity', ActivityIcon],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-bold transition-colors',
                tab === key ? 'bg-ink-100 text-ink-900' : 'text-ink-500 hover:bg-ink-50'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
              {key === 'updates' && comments.length > 0 && (
                <span className="rounded-full bg-ink-200 px-1.5 text-[10.5px] font-black text-ink-700">
                  {comments.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* content */}
        <div className="app-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {isLoading && (
            <div className="flex justify-center py-10">
              <Spinner className="text-ink-400" />
            </div>
          )}

          {tab === 'updates' && (
            <div className="space-y-4">
              {comments.length === 0 && (
                <p className="py-8 text-center text-[13.5px] text-ink-400">
                  No updates yet. Start the conversation below.
                </p>
              )}
              {comments.map((c: any) => (
                <div key={c.id} className="flex gap-2.5">
                  <Avatar name={c.user_name || '?'} color={c.user_color} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[13px] font-bold text-ink-900">{c.user_name}</span>
                      <span className="text-[11.5px] text-ink-400">{relativeTime(c.created_at)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-700">{c.body}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'activity' && (
            <div className="space-y-3">
              {activity.length === 0 && <p className="py-8 text-center text-[13.5px] text-ink-400">No activity yet.</p>}
              {activity.map((a: any) => (
                <div key={a.id} className="flex items-start gap-2.5">
                  <History className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300" />
                  <p className="flex-1 text-[13px] text-ink-600">
                    <span className="font-bold text-ink-900">{a.user_name || 'Abella'}</span>{' '}
                    {ACTIVITY_LABELS[a.type] || a.type.replace(/_/g, ' ')}
                    {a.payload?.column && (
                      <>
                        {' '}
                        , <span className="font-semibold">{a.payload.column}</span>
                        {a.payload?.value !== undefined && (
                          <span className="text-ink-500">
                            {' '}
                            → {typeof a.payload.value === 'string' ? a.payload.value : JSON.stringify(a.payload.value)}
                          </span>
                        )}
                      </>
                    )}
                    {a.payload?.name && typeof a.payload.name === 'string' && (
                      <span className="text-ink-500">, {a.payload.name}</span>
                    )}
                  </p>
                  <span className="shrink-0 text-[11px] text-ink-400">{formatDateTime(a.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* composer */}
        {tab === 'updates' && !readOnly && (
          <div className="border-t border-ink-200 bg-ink-50/60 p-4">
            <div className="rounded-xl border border-ink-200 bg-white p-2.5 shadow-sm">
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commentMutation.mutate(body);
                }}
                placeholder="Write an update...  (⌘ + Enter to send)"
                rows={2}
                className="w-full resize-none bg-transparent text-[13.5px] text-ink-900 outline-none placeholder:text-ink-400"
              />
              <div className="mt-1 flex items-center justify-between">
                <span className="text-[11px] text-ink-400">⌘ + Enter to send</span>
                <Button
                  size="sm"
                  disabled={!body.trim() || commentMutation.isPending}
                  onClick={() => commentMutation.mutate(body)}
                >
                  <Send className="h-3.5 w-3.5" />
                  Update
                </Button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
