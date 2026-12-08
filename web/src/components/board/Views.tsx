import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Star, Paperclip } from 'lucide-react';
import { CellDisplay } from './Cells';
import { cn, formatDate } from '../../lib/utils';
import type { Column, Group, Item, User } from '../../lib/types';

/* --------------------------------- kanban --------------------------------- */

export function KanbanView({
  groups,
  columns,
  items,
  members,
  onOpenItem,
  onAddItem,
  readOnly = false,
}: {
  groups: Group[];
  columns: Column[];
  items: Item[];
  members: User[];
  onOpenItem: (item: Item) => void;
  onAddItem: (groupId: string, name?: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="flex h-full gap-4 overflow-x-auto p-5 app-scroll">
      {groups.map((group) => {
        const groupItems: Item[] = (group as any).items ?? items.filter((i: Item) => i.group_id === group.id);
        return (
          <div key={group.id} className="flex w-[300px] shrink-0 flex-col rounded-2xl bg-ink-100/70 p-3">
            <div className="mb-3 flex items-center gap-2 px-1">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: group.color }} />
              <span className="text-[13.5px] font-bold text-ink-800">{group.name}</span>
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold text-ink-500">
                {groupItems.length}
              </span>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto app-scroll">
              {groupItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onOpenItem(item)}
                  className="block w-full rounded-xl border border-ink-200 bg-white p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-card"
                >
                  <p className="text-[13.5px] font-semibold leading-snug text-ink-900">{item.name}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {columns
                      .filter((c) => c.type === 'status' || c.type === 'date' || c.type === 'person')
                      .map((c) => {
                        const v = item.cells?.[c.id];
                        if (v === null || v === undefined || v === '') return null;
                        return (
                          <span key={c.id} className="contents">
                            <CellDisplay column={c} value={v} members={members} />
                          </span>
                        );
                      })}
                  </div>
                </button>
              ))}
              {!readOnly && (
                <button
                  onClick={() => onAddItem(group.id)}
                  className="flex w-full items-center gap-1.5 rounded-xl border border-dashed border-ink-300 px-3 py-2 text-[13px] font-semibold text-ink-500 transition-colors hover:border-brand-400 hover:text-brand-600"
                >
                  <Plus className="h-4 w-4" />
                  Add item
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------- gallery --------------------------------- */

export function GalleryView({
  columns,
  items,
  members,
  onOpenItem,
}: {
  columns: Column[];
  items: Item[];
  members: User[];
  onOpenItem: (item: Item) => void;
}) {
  const [cover, setCover] = useState<Record<string, string>>({});
  const covers = ['#6161FF', '#00C875', '#FF642E', '#A25DDC', '#037DA4', '#FDAB3D'];

  return (
    <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item, i) => (
        <button
          key={item.id}
          onClick={() => onOpenItem(item)}
          className="group overflow-hidden rounded-2xl border border-ink-200 bg-white text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-card"
        >
          <div
            className="flex h-24 items-center justify-center text-[28px]"
            style={{ background: `linear-gradient(135deg, ${cover[item.id] || covers[i % covers.length]}22, transparent)` }}
          >
            {item.color || '📄'}
          </div>
          <div className="p-4">
            <p className="truncate text-[14px] font-bold text-ink-900 group-hover:text-brand-600">{item.name}</p>
            <div className="mt-3 space-y-2">
              {columns
                .filter((c) => item.cells?.[c.id] !== null && item.cells?.[c.id] !== undefined && item.cells?.[c.id] !== '')
                .slice(0, 4)
                .map((c) => (
                  <div key={c.id} className="flex items-center gap-2">
                    <span className="w-20 shrink-0 truncate text-[11.5px] font-semibold text-ink-400">{c.title}</span>
                    <CellDisplay column={c} value={item.cells[c.id]} members={members} />
                  </div>
                ))}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

/* -------------------------------- calendar -------------------------------- */

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarView({
  columns,
  items,
  members,
  onOpenItem,
}: {
  columns: Column[];
  items: Item[];
  members: User[];
  onOpenItem: (item: Item) => void;
}) {
  const dateColumn = columns.find((c) => c.type === 'date');
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const first = new Date(cursor.year, cursor.month, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();

  const cells = useMemo(() => {
    const arr: { date: Date | null; day: number }[] = [];
    for (let i = 0; i < startOffset; i++) arr.push({ date: null, day: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      arr.push({ date: new Date(cursor.year, cursor.month, d), day: d });
    }
    while (arr.length % 7 !== 0) arr.push({ date: null, day: 0 });
    return arr;
  }, [cursor, startOffset, daysInMonth]);

  const byDay = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const item of items) {
      if (!dateColumn) continue;
      const v = item.cells?.[dateColumn.id];
      if (!v) continue;
      const key = new Date(v).toDateString();
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return map;
  }, [items, dateColumn]);

  const today = new Date().toDateString();

  return (
    <div className="p-5">
      <div className="mb-4 flex items-center gap-2">
        <h3 className="text-[17px] font-extrabold text-ink-900">
          {MONTHS[cursor.month]} {cursor.year}
        </h3>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() =>
              setCursor((c) =>
                c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }
              )
            }
            className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              const d = new Date();
              setCursor({ year: d.getFullYear(), month: d.getMonth() });
            }}
            className="rounded-lg px-3 py-1.5 text-[12.5px] font-bold text-ink-600 hover:bg-ink-100"
          >
            Today
          </button>
          <button
            onClick={() =>
              setCursor((c) =>
                c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }
              )
            }
            className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {!dateColumn && (
        <p className="mb-4 rounded-xl bg-ink-100 px-4 py-3 text-[13px] text-ink-600">
          Add a <span className="font-bold">Date</span> column to populate the calendar view.
        </p>
      )}

      <div className="overflow-hidden rounded-xl border border-ink-200 bg-white">
        <div className="grid grid-cols-7 border-b border-ink-200 bg-ink-50">
          {DOW.map((d) => (
            <div key={d} className="px-2 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-ink-400">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((c, i) => {
            const key = c.date?.toDateString();
            const dayItems = key ? byDay.get(key) || [] : [];
            const isToday = key === today;
            return (
              <div
                key={i}
                className={cn(
                  'min-h-[112px] border-b border-r border-ink-100 p-1.5 last:border-r-0',
                  !c.date && 'bg-ink-50/60'
                )}
              >
                {c.date && (
                  <>
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold',
                        isToday ? 'bg-brand-500 text-white' : 'text-ink-500'
                      )}
                    >
                      {c.day}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayItems.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          onClick={() => onOpenItem(item)}
                          className="block w-full truncate rounded-md bg-brand-50 px-1.5 py-1 text-left text-[11.5px] font-semibold text-brand-700 hover:bg-brand-100"
                        >
                          {item.name}
                        </button>
                      ))}
                      {dayItems.length > 3 && (
                        <p className="px-1 text-[11px] font-semibold text-ink-400">+{dayItems.length - 3} more</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- timeline -------------------------------- */

export function TimelineView({
  columns,
  items,
  onOpenItem,
}: {
  columns: Column[];
  items: Item[];
  onOpenItem: (item: Item) => void;
}) {
  const dateColumn = columns.find((c) => c.type === 'date');
  const [range, setRange] = useState(30);

  const dated = useMemo(
    () =>
      items
        .map((i) => ({ item: i, date: dateColumn ? i.cells?.[dateColumn.id] : null }))
        .filter((x) => x.date) as { item: Item; date: string }[],
    [items, dateColumn]
  );

  const { min, max } = useMemo(() => {
    if (!dated.length) {
      const now = Date.now();
      return { min: now - 7 * 864e5, max: now + 14 * 864e5 };
    }
    const times = dated.map((d) => new Date(d.date).getTime());
    const lo = Math.min(...times);
    const hi = Math.max(...times);
    return { min: lo - 2 * 864e5, max: hi + 3 * 864e5 };
  }, [dated]);

  const total = Math.max(1, max - min);
  const dayWidth = 34;

  return (
    <div className="p-5">
      {!dateColumn && (
        <p className="mb-4 rounded-xl bg-ink-100 px-4 py-3 text-[13px] text-ink-600">
          Add a <span className="font-bold">Date</span> column to populate the timeline view.
        </p>
      )}

      <div className="mb-3 flex items-center gap-2">
        <span className="text-[13px] font-semibold text-ink-600">Range</span>
        {[14, 30, 60, 90].map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={cn(
              'rounded-lg px-2.5 py-1 text-[12px] font-bold transition-colors',
              range === r ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-600 hover:bg-ink-200'
            )}
          >
            {r}d
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-ink-200 bg-white app-scroll">
        <div className="min-w-max">
          <div className="flex border-b border-ink-200 bg-ink-50">
            <div className="w-[260px] shrink-0 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">
              Item
            </div>
            <div className="relative h-9" style={{ width: total / 864e5 * dayWidth }}>
              {Array.from({ length: Math.ceil(total / 864e5) }).map((_, i) => {
                const d = new Date(min + i * 864e5);
                if (d.getDay() !== 1) return null;
                return (
                  <span
                    key={i}
                    className="absolute top-2 -translate-x-1/2 text-[10px] font-semibold text-ink-400"
                    style={{ left: i * dayWidth }}
                  >
                    {d.getDate()}/{d.getMonth() + 1}
                  </span>
                );
              })}
            </div>
          </div>

          {dated.map(({ item, date }) => {
            const t = new Date(date).getTime();
            const offset = ((t - min) / 864e5) * dayWidth;
            return (
              <div key={item.id} className="flex items-center border-b border-ink-100">
                <button
                  onClick={() => onOpenItem(item)}
                  className="w-[260px] shrink-0 truncate px-3 py-2.5 text-left text-[13px] font-medium text-ink-900 hover:text-brand-600"
                >
                  {item.name}
                </button>
                <div className="relative h-10" style={{ width: total / 864e5 * dayWidth }}>
                  <div
                    className="absolute top-1.5 flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold text-white shadow-sm"
                    style={{ left: offset, background: '#6161FF' }}
                  >
                    <Star className="h-3 w-3 fill-white/70 text-white/70" />
                    {formatDate(date)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
