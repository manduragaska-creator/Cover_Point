import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Plus,
  Star,
  MoreHorizontal,
  LayoutGrid,
  KanbanSquare,
  Images,
  CalendarDays,
  GanttChartSquare,
  Filter,
  ArrowUpDown,
  Group as GroupIcon,
  Copy,
  Trash2,
  Share2,
  Settings2,
  Activity as ActivityIcon,
  Zap,
  List,
  X,
  Check,
  Eye,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useWorkspace } from '../../lib/workspace';
import { canEdit as canEditRole } from '../../lib/permissions';
import { Button, IconButton, Menu, MenuItem, MenuSeparator, Modal, Field, Input, Avatar, useToast, Spinner, EmptyState } from '../../components/ui';
import { TableView } from '../../components/board/TableView';
import { KanbanView, GalleryView, CalendarView, TimelineView } from '../../components/board/Views';
import { ItemDrawer } from '../../components/board/ItemDrawer';
import { COLUMN_ICONS, COLUMN_TYPE_NAMES } from '../../components/board/Cells';
import { cn, relativeTime } from '../../lib/utils';
import type { Board, Column, Group, Item } from '../../lib/types';

type ViewType = 'table' | 'kanban' | 'gallery' | 'calendar' | 'timeline';

const VIEWS: { id: ViewType; label: string; icon: any }[] = [
  { id: 'table', label: 'Table', icon: List },
  { id: 'kanban', label: 'Kanban', icon: KanbanSquare },
  { id: 'gallery', label: 'Gallery', icon: Images },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'timeline', label: 'Timeline', icon: GanttChartSquare },
];

interface FilterRule {
  columnId: string;
  values: string[];
}

export default function BoardPage() {
  const { boardId } = useParams();
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const toast = useToast();
  const { user } = useAuth();
  const { role } = useWorkspace();
  const readOnly = !canEditRole(role);

  const [view, setView] = useState<ViewType>('table');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<FilterRule[]>([]);
  const [groupBy, setGroupBy] = useState<string>('none');
  const [sort, setSort] = useState<{ columnId: string; dir: 'asc' | 'desc' } | null>(null);
  const [openItem, setOpenItem] = useState<Item | null>(null);
  const [tab, setTab] = useState<'board' | 'activity' | 'automations'>('board');
  const [addingColumn, setAddingColumn] = useState(false);
  const [renaming, setRenaming] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['board', boardId],
    queryFn: () => api.get<{ board: Board }>(`/boards/${boardId}`),
    enabled: !!boardId,
  });

  const board = data?.board;

  useEffect(() => {
    const itemParam = params.get('item');
    if (itemParam && board) {
      const found = board.items.find((i) => i.id === itemParam);
      if (found) setOpenItem(found);
    }
  }, [params, board]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['board', boardId] });
    queryClient.invalidateQueries({ queryKey: ['boards'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const cellMutation = useMutation({
    mutationFn: ({ itemId, columnId, value }: any) =>
      api.post(`/items/${itemId}/cells`, { columnId, value }),
    onSuccess: invalidate,
    onError: (e: any) => toast.push({ title: 'Update failed', description: e.message, tone: 'error' }),
  });

  const itemMutation = useMutation({
    mutationFn: ({ id, body }: any) => api.patch(`/items/${id}`, body),
    onSuccess: invalidate,
  });

  const groupMutation = useMutation({
    mutationFn: ({ id, body }: any) => api.patch(`/groups/${id}`, body),
    onSuccess: invalidate,
  });

  const columnMutation = useMutation({
    mutationFn: ({ id, body }: any) => api.patch(`/columns/${id}`, body),
    onSuccess: invalidate,
  });

  const addItemMutation = useMutation({
    mutationFn: async (opts: { groupId: string; name?: string }) => {
      const isVirtual = opts.groupId.startsWith('virtual-');
      const realGroupId = isVirtual ? board?.groups[0]?.id : opts.groupId;
      if (!realGroupId) throw new Error('This board has no groups yet');
      const res = await api.post<{ item: Item }>(`/boards/${boardId}/items`, {
        groupId: realGroupId,
        name: opts.name?.trim() || 'New item',
      });
      if (isVirtual && board) {
        const col = board.columns.find((c) => c.id === groupBy);
        const label = opts.groupId.replace(/^virtual-/, '');
        if (col) await api.post(`/items/${res.item.id}/cells`, { columnId: col.id, value: label });
      }
      return res;
    },
    onSuccess: invalidate,
  });

  const addGroupMutation = useMutation({
    mutationFn: () => api.post(`/boards/${boardId}/groups`, { name: 'New group' }),
    onSuccess: invalidate,
  });

  const deleteItemMutation = useMutation({
    mutationFn: (id: string) => api.del(`/items/${id}`),
    onSuccess: invalidate,
  });

  /* ------------------------------- derived ------------------------------- */

  const visibleItems = useMemo(() => {
    if (!board) return [];
    let items = [...board.items];

    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          Object.values(i.cells || {}).some((v) => String(v ?? '').toLowerCase().includes(q))
      );
    }

    if (filters.length) {
      items = items.filter((item) =>
        filters.every((f) => {
          const v = item.cells?.[f.columnId];
          if (v === null || v === undefined) return false;
          const str = Array.isArray(v) ? v.join(',') : typeof v === 'object' ? v.title ?? '' : String(v);
          return f.values.some((fv) => str.toLowerCase().includes(fv.toLowerCase()));
        })
      );
    }

    if (sort) {
      const dir = sort.dir === 'asc' ? 1 : -1;
      items.sort((a, b) => {
        const av = a.cells?.[sort.columnId];
        const bv = b.cells?.[sort.columnId];
        const an = Number(av);
        const bn = Number(bv);
        if (!Number.isNaN(an) && !Number.isNaN(bn) && av !== null && bv !== null) return (an - bn) * dir;
        return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
      });
    }

    return items;
  }, [board, search, filters, sort]);

  const groups = useMemo<Group[]>(() => {
    if (!board) return [];
    if (groupBy === 'none') return board.groups;

    const col = board.columns.find((c) => c.id === groupBy);
    if (!col) return board.groups;

    const map = new Map<string, { name: string; color: string; items: Item[] }>();

    for (const item of visibleItems) {
      const raw = item.cells?.[col.id];
      let name = 'Empty';
      let color = '#C4C4C4';
      if (col.type === 'status' || col.type === 'dropdown') {
        const label = typeof raw === 'string' ? raw : raw?.title;
        if (label) {
          name = label;
          color = col.settings?.labels?.find((l: any) => l.title === label)?.color || '#6161FF';
        }
      } else if (col.type === 'person') {
        const ids = Array.isArray(raw) ? raw : raw ? [raw] : [];
        const person = board.members.find((m) => m.id === ids[0]);
        if (person) {
          name = person.name;
          color = person.color;
        }
      } else if (raw !== null && raw !== undefined && raw !== '') {
        name = String(raw);
        color = '#6161FF';
      }
      if (!map.has(name)) map.set(name, { name, color, items: [] });
      map.get(name)!.items.push(item);
    }

    return [...map.entries()].map(([key, g], i) => ({
      id: `virtual-${key}`,
      board_id: board.id,
      name: g.name,
      color: g.color,
      collapsed: 0,
      position: i,
      items: g.items,
    })) as any;
  }, [board, groupBy, visibleItems]);

  /** Groups always carry their own item list so virtual (group-by) groups render correctly. */
  const groupsWithItems = useMemo(
    () =>
      groups.map((g) => ({
        ...g,
        items: groupBy === 'none' ? visibleItems.filter((i) => i.group_id === g.id) : ((g as any).items || []),
      })),
    [groups, visibleItems, groupBy]
  );

  /* -------------------------------- render -------------------------------- */

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner className="text-ink-400" />
      </div>
    );
  }

  if (error || !board) {
    return (
      <EmptyState
        icon={<LayoutGrid className="h-6 w-6" />}
        title="Board not found"
        description="This board may have been deleted, or you may not have access to it."
      />
    );
  }

  const starred = !!board.starred;
  const canDelete = role === 'admin' || board.created_by === user?.id;

  return (
    <div className="flex h-full flex-col">
      {/* board header */}
      <div className="border-b border-ink-200 bg-white px-5 pt-4 lg:px-6">
        <div className="flex items-start gap-3">
          <BoardIconPicker board={board} />
          <div className="min-w-0 flex-1">
            {renaming ? (
              <input
                autoFocus
                defaultValue={board.name}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== board.name) api.patch(`/boards/${board.id}`, { name: v }).then(invalidate);
                  setRenaming(false);
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                className="w-full max-w-lg bg-transparent text-[22px] font-extrabold tracking-[-0.02em] text-ink-900 outline-none"
              />
            ) : (
              <button
                onClick={() => setRenaming(true)}
                className="block max-w-lg truncate text-left text-[22px] font-extrabold tracking-[-0.02em] text-ink-900 hover:text-brand-600"
              >
                {board.name}
              </button>
            )}
            <p className="mt-0.5 truncate text-[13px] text-ink-500">
              {board.description || 'No description yet'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div className="mr-1 hidden items-center -space-x-1.5 sm:flex">
              {board.members.slice(0, 5).map((m) => (
                <Avatar key={m.id} name={m.name} color={m.color} size={26} />
              ))}
              {board.members.length > 5 && (
                <span className="inline-flex h-[26px] w-[26px] items-center justify-center rounded-full bg-ink-200 text-[10.5px] font-bold text-ink-700 ring-2 ring-white">
                  +{board.members.length - 5}
                </span>
              )}
            </div>
            <IconButton
              label={starred ? 'Remove from favorites' : 'Add to favorites'}
              onClick={async () => {
                await api.post(`/boards/${board.id}/star`);
                invalidate();
              }}
            >
              <Star className={cn('h-[18px] w-[18px]', starred && 'fill-sun text-sun')} />
            </IconButton>
            <Button size="sm" variant="secondary" className="hidden sm:inline-flex">
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Button>
            <Menu
              align="right"
              width="w-52"
              trigger={({ toggle }) => (
                <IconButton label="Board options" onClick={toggle}>
                  <MoreHorizontal className="h-[18px] w-[18px]" />
                </IconButton>
              )}
            >
              {(close) => (
                <>
                  <MenuItem
                    onClick={async () => {
                      close();
                      const res = await api.post<{ board: Board }>(`/boards/${board.id}/duplicate`);
                      invalidate();
                      toast.push({ title: 'Board duplicated', description: res.board.name, tone: 'success' });
                    }}
                    icon={<Copy className="h-4 w-4" />}
                  >
                    Duplicate board
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      close();
                      setAddingColumn(true);
                    }}
                    icon={<Plus className="h-4 w-4" />}
                  >
                    Add column
                  </MenuItem>
                  <MenuSeparator />
                  {canDelete && (
                    <MenuItem
                      danger
                      onClick={async () => {
                        close();
                        if (!window.confirm(`Delete "${board.name}" and everything on it?`)) return;
                        await api.del(`/boards/${board.id}`);
                        queryClient.invalidateQueries({ queryKey: ['boards'] });
                        window.location.href = '/app/boards';
                      }}
                      icon={<Trash2 className="h-4 w-4" />}
                    >
                      Delete board
                    </MenuItem>
                  )}
                </>
              )}
            </Menu>
          </div>
        </div>

        {/* tabs */}
        <div className="mt-3 flex items-center gap-1">
          {(
            [
              ['board', 'Board', LayoutGrid],
              ['activity', 'Activity', ActivityIcon],
              ...(readOnly ? [] : [['automations', 'Automations', Zap] as const]),
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'relative inline-flex items-center gap-1.5 px-3 py-2.5 text-[13.5px] font-bold transition-colors',
                tab === key ? 'text-brand-600' : 'text-ink-500 hover:text-ink-800'
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
              {tab === key && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-500" />}
            </button>
          ))}
        </div>
      </div>

      {/* toolbar */}
      {tab === 'board' && (
        <>
          {readOnly && (
            <div className="flex items-center gap-2.5 border-b border-ink-200 bg-ink-50 px-5 py-2.5 text-[12.5px] text-ink-600 lg:px-6">
              <Eye className="h-4 w-4 shrink-0 text-ink-400" />
              <span>
                You are viewing this board as a <span className="font-bold text-ink-800">Viewer</span>. You can
                browse and follow updates, but only members and admins can make changes.
              </span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 border-b border-ink-200 bg-white px-5 py-2.5 lg:px-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search this board"
              className="h-9 w-[220px] rounded-lg border border-ink-200 bg-ink-50 pl-8 pr-7 text-[13px] outline-none transition-colors placeholder:text-ink-400 focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <FilterMenu
            board={board}
            filters={filters}
            setFilters={setFilters}
          />

          <GroupByMenu board={board} groupBy={groupBy} setGroupBy={setGroupBy} />

          <SortMenu board={board} sort={sort} setSort={setSort} />

          <div className="ml-auto flex items-center gap-1 rounded-lg border border-ink-200 p-0.5">
            {VIEWS.map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  onClick={() => setView(v.id)}
                  title={v.label}
                  className={cn(
                    'flex h-7 w-8 items-center justify-center rounded-md transition-colors',
                    view === v.id ? 'bg-ink-900 text-white' : 'text-ink-500 hover:bg-ink-100'
                  )}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
          </div>
        </>
      )}

      {/* body */}
      <div className="app-scroll min-h-0 flex-1 overflow-auto bg-white">
        {tab === 'board' && (
          <>
            {view === 'table' && (
              <TableView
                board={board}
                groups={groupsWithItems}
                columns={board.columns}
                items={visibleItems}
                members={board.members}
                onOpenItem={setOpenItem}
                onCellChange={(itemId, columnId, value) => cellMutation.mutate({ itemId, columnId, value })}
                onAddItem={(groupId, name) => addItemMutation.mutate({ groupId, name })}
                onAddGroup={() => addGroupMutation.mutate()}
                onRenameGroup={(id, name) => groupMutation.mutate({ id, body: { name } })}
                onDeleteGroup={async (id) => {
                  if (!window.confirm('Delete this group and its items?')) return;
                  await api.del(`/groups/${id}`);
                  invalidate();
                }}
                onAddColumn={() => setAddingColumn(true)}
                onRenameColumn={(id, title) => columnMutation.mutate({ id, body: { title } })}
                onDeleteColumn={async (id) => {
                  if (!window.confirm('Delete this column and its values?')) return;
                  await api.del(`/columns/${id}`);
                  invalidate();
                }}
                onMoveItem={(itemId, groupId) => {
                  if (groupId.startsWith('virtual-')) {
                    const col = board.columns.find((c) => c.id === groupBy);
                    const label = groupId.replace(/^virtual-/, '');
                    if (col) cellMutation.mutate({ itemId, columnId: col.id, value: label });
                  } else {
                    itemMutation.mutate({ id: itemId, body: { groupId } });
                  }
                }}
                readOnly={readOnly}
              />
            )}
            {view === 'kanban' && (
              <KanbanView
                groups={groupsWithItems}
                columns={board.columns}
                items={visibleItems}
                members={board.members}
                onOpenItem={setOpenItem}
                onAddItem={(groupId, name) => addItemMutation.mutate({ groupId, name })}
                readOnly={readOnly}
              />
            )}
            {view === 'gallery' && (
              <GalleryView columns={board.columns} items={visibleItems} members={board.members} onOpenItem={setOpenItem} />
            )}
            {view === 'calendar' && (
              <CalendarView columns={board.columns} items={visibleItems} members={board.members} onOpenItem={setOpenItem} />
            )}
            {view === 'timeline' && (
              <TimelineView columns={board.columns} items={visibleItems} onOpenItem={setOpenItem} />
            )}
          </>
        )}

        {tab === 'activity' && <BoardActivity boardId={board.id} />}
        {tab === 'automations' && <BoardAutomations board={board} />}
      </div>

      {openItem && (
        <ItemDrawer
          item={openItem}
          board={board}
          onClose={() => {
            setOpenItem(null);
            if (params.get('item')) {
              params.delete('item');
              setParams(params, { replace: true });
            }
          }}
          onDelete={(id) => deleteItemMutation.mutate(id)}
          readOnly={readOnly}
        />
      )}

      <AddColumnModal
        open={addingColumn}
        onClose={() => setAddingColumn(false)}
        boardId={board.id}
        onCreated={invalidate}
      />
    </div>
  );
}

/* ------------------------------ icon picker ------------------------------- */

function BoardIconPicker({ board }: { board: Board }) {
  const [open, setOpen] = useState(false);
  const icons = ['🗂️', '🎯', '💻', '📣', '🎨', '📊', '💰', '🚀', '🧠', '🗓️', '🔄', '🧑‍💼', '🎧', '📝', '⚡', '🏗️', '📦', '🧪'];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-100 text-[20px] transition-colors hover:bg-ink-200"
        title="Change board icon"
      >
        {board.icon}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-12 z-[70] grid w-[280px] grid-cols-6 gap-1 rounded-xl border border-ink-200 bg-white p-2 shadow-pop animate-scale-in">
            {icons.map((ic) => (
              <button
                key={ic}
                onClick={async () => {
                  await api.patch(`/boards/${board.id}`, { icon: ic });
                  setOpen(false);
                  window.location.reload();
                }}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[18px] hover:bg-ink-100"
              >
                {ic}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------- filter menu ------------------------------ */

function FilterMenu({
  board,
  filters,
  setFilters,
}: {
  board: Board;
  filters: FilterRule[];
  setFilters: (f: FilterRule[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const filterable = board.columns.filter((c) =>
    ['status', 'dropdown', 'person', 'date', 'checkbox'].includes(c.type)
  );

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-bold transition-colors',
          filters.length
            ? 'border-brand-300 bg-brand-50 text-brand-700'
            : 'border-ink-200 text-ink-600 hover:bg-ink-50'
        )}
      >
        <Filter className="h-4 w-4" />
        Filter
        {filters.length > 0 && (
          <span className="rounded-full bg-brand-500 px-1.5 text-[10.5px] font-black text-white">{filters.length}</span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-11 z-[70] w-[300px] rounded-xl border border-ink-200 bg-white p-2.5 shadow-pop animate-scale-in">
            <p className="px-1 pb-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">Filter by</p>
            {filterable.length === 0 && (
              <p className="px-1 py-3 text-[12.5px] text-ink-400">No filterable columns on this board.</p>
            )}
            {filterable.map((col) => {
              const rule = filters.find((f) => f.columnId === col.id);
              const options =
                col.type === 'status' || col.type === 'dropdown'
                  ? (col.settings?.labels || []).map((l: any) => l.title)
                  : col.type === 'person'
                  ? board.members.map((m) => m.name)
                  : col.type === 'checkbox'
                  ? ['Yes', 'No']
                  : [];
              return (
                <div key={col.id} className="mb-2 last:mb-0">
                  <p className="px-1 pb-1 text-[12.5px] font-bold text-ink-700">{col.title}</p>
                  <div className="flex flex-wrap gap-1">
                    {options.map((opt: string) => {
                      const on = rule?.values.includes(opt);
                      return (
                        <button
                          key={opt}
                          onClick={() => {
                            const others = filters.filter((f) => f.columnId !== col.id);
                            const current = rule?.values || [];
                            const next = on ? current.filter((v) => v !== opt) : [...current, opt];
                            setFilters([...others, ...(next.length ? [{ columnId: col.id, values: next }] : [])]);
                          }}
                          className={cn(
                            'rounded-lg border px-2 py-1 text-[11.5px] font-semibold transition-colors',
                            on ? 'border-brand-400 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-600 hover:bg-ink-50'
                          )}
                        >
                          {on && <Check className="mr-1 inline h-3 w-3" />}
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {filters.length > 0 && (
              <button
                onClick={() => setFilters([])}
                className="mt-1 w-full rounded-lg bg-ink-100 py-1.5 text-[12.5px] font-bold text-ink-600 hover:bg-ink-200"
              >
                Clear all filters
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function GroupByMenu({
  board,
  groupBy,
  setGroupBy,
}: {
  board: Board;
  groupBy: string;
  setGroupBy: (g: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const options = board.columns.filter((c) => ['status', 'dropdown', 'person'].includes(c.type));
  const current = board.columns.find((c) => c.id === groupBy);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-200 px-2.5 text-[13px] font-bold text-ink-600 transition-colors hover:bg-ink-50"
      >
        <GroupIcon className="h-4 w-4" />
        {current ? `Group: ${current.title}` : 'Group by'}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-11 z-[70] w-[240px] rounded-xl border border-ink-200 bg-white p-1.5 shadow-pop animate-scale-in">
            <button
              onClick={() => {
                setGroupBy('none');
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-semibold text-ink-700 hover:bg-ink-100"
            >
              <LayoutGrid className="h-4 w-4 text-ink-400" />
              Default groups
              {groupBy === 'none' && <Check className="ml-auto h-4 w-4 text-brand-500" />}
            </button>
            {options.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setGroupBy(c.id);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-semibold text-ink-700 hover:bg-ink-100"
              >
                <span className="h-3 w-3 rounded-full bg-ink-300" />
                {c.title}
                {groupBy === c.id && <Check className="ml-auto h-4 w-4 text-brand-500" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SortMenu({
  board,
  sort,
  setSort,
}: {
  board: Board;
  sort: { columnId: string; dir: 'asc' | 'desc' } | null;
  setSort: (s: any) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = board.columns.find((c) => c.id === sort?.columnId);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-bold transition-colors',
          sort ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-600 hover:bg-ink-50'
        )}
      >
        <ArrowUpDown className="h-4 w-4" />
        {current ? `${current.title} ${sort!.dir === 'asc' ? '↑' : '↓'}` : 'Sort'}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-11 z-[70] w-[240px] rounded-xl border border-ink-200 bg-white p-1.5 shadow-pop animate-scale-in">
            {board.columns.map((c) => (
              <div key={c.id} className="flex items-center">
                <button
                  onClick={() => {
                    setSort({ columnId: c.id, dir: sort?.columnId === c.id && sort.dir === 'asc' ? 'desc' : 'asc' });
                    setOpen(false);
                  }}
                  className="flex flex-1 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-semibold text-ink-700 hover:bg-ink-100"
                >
                  {c.title}
                  {sort?.columnId === c.id && <Check className="ml-auto h-4 w-4 text-brand-500" />}
                </button>
                {sort?.columnId === c.id && (
                  <button
                    onClick={() => {
                      setSort({ columnId: c.id, dir: sort.dir === 'asc' ? 'desc' : 'asc' });
                      setOpen(false);
                    }}
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-ink-100"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
            {sort && (
              <>
                <MenuSeparator />
                <button
                  onClick={() => {
                    setSort(null);
                    setOpen(false);
                  }}
                  className="w-full rounded-lg px-2.5 py-2 text-left text-[13px] font-semibold text-ink-500 hover:bg-ink-100"
                >
                  Clear sorting
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------ activity tab ------------------------------ */

function BoardActivity({ boardId }: { boardId: string }) {
  const { data } = useQuery({
    queryKey: ['board-activity', boardId],
    queryFn: () => api.get<{ activity: any[] }>(`/boards/${boardId}/activity`),
  });

  const labels: Record<string, string> = {
    item_created: 'created',
    item_renamed: 'renamed',
    item_moved: 'moved',
    cell_updated: 'updated',
    comment_added: 'commented on',
    group_created: 'added group',
    column_created: 'added column',
    board_created: 'created the board',
    automation_created: 'created an automation',
    automation_triggered: 'ran automation',
  };

  return (
    <div className="mx-auto max-w-3xl p-6">
      <h2 className="text-[18px] font-extrabold">Activity</h2>
      <p className="mt-1 text-[13.5px] text-ink-500">Everything that happened on this board.</p>
      <div className="mt-6 space-y-1">
        {(data?.activity || []).map((a) => (
          <div key={a.id} className="flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-ink-50">
            <Avatar name={a.user_name || 'Abella'} color={a.user_color} size={30} />
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] text-ink-700">
                <span className="font-bold text-ink-900">{a.user_name || 'Abella'}</span> {labels[a.type] || a.type}{' '}
                {a.item_name && <span className="font-semibold">{a.item_name}</span>}
                {a.payload?.column && (
                  <span className="text-ink-500">
                    {' '}
                    , {a.payload.column}
                    {a.payload?.value !== undefined && ` → ${a.payload.value}`}
                  </span>
                )}
              </p>
              <p className="mt-0.5 text-[11.5px] text-ink-400">{relativeTime(a.created_at)}</p>
            </div>
          </div>
        ))}
        {(!data?.activity || data.activity.length === 0) && (
          <p className="py-10 text-center text-[13.5px] text-ink-400">No activity yet.</p>
        )}
      </div>
    </div>
  );
}

/* ----------------------------- automations tab ---------------------------- */

const ACTION_LABELS: Record<string, string> = {
  set_status: 'set the status',
  set_cell: 'update a column',
  assign: 'assign an owner',
  move_group: 'move the item to another group',
  notify: 'notify the team',
};

function BoardAutomations({ board }: { board: Board }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { data } = useQuery({
    queryKey: ['automations', board.id],
    queryFn: () => api.get<{ automations: any[] }>(`/boards/${board.id}/automations`),
  });

  const toggle = async (a: any) => {
    await api.patch(`/automations/${a.id}`, { enabled: !a.enabled });
    queryClient.invalidateQueries({ queryKey: ['automations', board.id] });
  };

  const remove = async (a: any) => {
    await api.del(`/automations/${a.id}`);
    queryClient.invalidateQueries({ queryKey: ['automations', board.id] });
    toast.push({ title: 'Automation deleted' });
  };

  const statusCol = board.columns.find((c) => c.type === 'status');

  const create = async () => {
    if (!statusCol) {
      toast.push({ title: 'Add a Status column first', description: 'Automations trigger off status changes.', tone: 'error' });
      return;
    }
    const label = statusCol.settings?.labels?.[0]?.title;
    await api.post(`/boards/${board.id}/automations`, {
      name: `When status becomes ${label}`,
      trigger: { type: 'status_change', columnId: statusCol.id, value: label },
      actions: [{ type: 'notify', title: 'Status changed', body: 'An item changed status.' }],
    });
    queryClient.invalidateQueries({ queryKey: ['automations', board.id] });
  };

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <h2 className="text-[18px] font-extrabold">Automations</h2>
          <p className="mt-1 text-[13.5px] text-ink-500">
            When something happens on this board, do something about it automatically.
          </p>
        </div>
        <Button onClick={create}>
          <Plus className="h-4 w-4" />
          Create automation
        </Button>
      </div>

      <div className="mt-6 space-y-3">
        {(data?.automations || []).map((a) => (
          <div key={a.id} className="rounded-2xl border border-ink-200 bg-white p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sun/20 text-[16px]">
                ⚡
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-ink-900">{a.name}</p>
                <p className="mt-1 text-[12.5px] text-ink-500">
                  When <span className="font-bold text-ink-700">{a.trigger?.value || 'status changes'}</span> →{' '}
                  {(a.actions || []).map((act: any) => ACTION_LABELS[act.type] || act.type).join(', ') || 'no action'}
                </p>
              </div>
              <button
                onClick={() => toggle(a)}
                className={cn(
                  'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
                  a.enabled ? 'bg-brand-500' : 'bg-ink-300'
                )}
              >
                <span
                  className={cn(
                    'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
                    a.enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
                  )}
                />
              </button>
              <button
                onClick={() => remove(a)}
                className="rounded-lg p-1.5 text-ink-400 hover:bg-red-50 hover:text-coral"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        {(!data?.automations || data.automations.length === 0) && (
          <EmptyState
            icon={<Zap className="h-6 w-6" />}
            title="No automations yet"
            description="Create one to move items, notify teammates or update columns automatically."
            action={<Button onClick={create}>Create automation</Button>}
          />
        )}
      </div>
    </div>
  );
}

/* ----------------------------- add column modal --------------------------- */

const COLUMN_TYPES = Object.keys(COLUMN_TYPE_NAMES) as (keyof typeof COLUMN_TYPE_NAMES)[];

function AddColumnModal({
  open,
  onClose,
  boardId,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  boardId: string;
  onCreated: () => void;
}) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<(typeof COLUMN_TYPES)[number]>('text');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle('');
      setType('text');
    }
  }, [open]);

  const submit = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      await api.post(`/boards/${boardId}/columns`, { title: title.trim(), type });
      onCreated();
      onClose();
      toast.push({ title: 'Column added', description: title, tone: 'success' });
    } catch (e: any) {
      toast.push({ title: 'Could not add column', description: e.message, tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Add a column" width="max-w-md">
      <div className="space-y-4">
        <Field label="Column name">
          <Input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Effort"
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </Field>
        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink-700">Column type</p>
          <div className="grid grid-cols-2 gap-1.5">
            {COLUMN_TYPES.map((t) => {
              const Icon = COLUMN_ICONS[t];
              return (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors',
                    type === t ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-ink-200 text-ink-700 hover:bg-ink-50'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate text-[12.5px] font-bold">{COLUMN_TYPE_NAMES[t]}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || !title.trim()}>
            {busy ? 'Adding...' : 'Add column'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
