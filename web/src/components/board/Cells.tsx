import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Star,
  Link2,
  CalendarDays,
  Hash,
  Type,
  AlignLeft,
  CircleDot,
  ChevronDown,
  UserRound,
  X,
} from 'lucide-react';
import { Avatar } from '../ui';
import { cn, formatDate, hexToRgba, isOverdue } from '../../lib/utils';
import type { Column, User } from '../../lib/types';

/* -------------------------------- popover --------------------------------- */

export function Popover({
  anchor,
  onClose,
  children,
  width = 300,
  align = 'left',
}: {
  anchor: HTMLElement | null;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  align?: 'left' | 'right';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const left = align === 'right' ? r.right - width : r.left;
    const clampedLeft = Math.max(12, Math.min(left, window.innerWidth - width - 12));
    const spaceBelow = window.innerHeight - r.bottom;
    const top = spaceBelow < 280 ? Math.max(12, r.top - 12 - Math.min(320, spaceBelow)) : r.bottom + 6;
    setPos({ top, left: clampedLeft });
  }, [anchor, width, align]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener('keydown', onKey);
    // Defer so the opening click doesn't immediately close.
    const timer = window.setTimeout(() => {
      document.addEventListener('mousedown', onDown);
    }, 0);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', onDown);
    };
  }, [onClose]);

  if (!anchor) return null;

  return createPortal(
    <div className="fixed inset-0 z-[130]">
      <div
        ref={ref}
        style={{ top: pos.top, left: pos.left, width }}
        onMouseDown={(e) => e.stopPropagation()}
        className="absolute animate-scale-in rounded-xl border border-ink-200 bg-white p-2 shadow-pop"
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

/* ------------------------------ cell display ------------------------------ */

export function CellDisplay({
  column,
  value,
  members = [],
}: {
  column: Column;
  value: any;
  members?: User[];
}) {
  if (value === null || value === undefined || value === '') {
    return <span className="text-[13px] text-ink-300">-</span>;
  }

  switch (column.type) {
    case 'status': {
      const label = typeof value === 'string' ? value : value?.title;
      const color = (typeof value === 'object' && value?.color) || column.settings?.labels?.find((l: any) => l.title === label)?.color || '#6161FF';
      return (
        <span
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-[3px] text-[11.5px] font-bold"
          style={{ background: hexToRgba(color, 0.16), color }}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
          {label}
        </span>
      );
    }
    case 'dropdown': {
      const label = typeof value === 'string' ? value : value?.title;
      const color = column.settings?.labels?.find((l: any) => l.title === label)?.color || '#6161FF';
      return (
        <span
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-[3px] text-[11.5px] font-bold"
          style={{ background: hexToRgba(color, 0.14), color }}
        >
          {label}
        </span>
      );
    }
    case 'person': {
      const ids = Array.isArray(value) ? value : [value];
      const people = ids.map((id) => members.find((m) => m.id === id)).filter(Boolean) as User[];
      if (!people.length) return <span className="text-[13px] text-ink-300">-</span>;
      return (
        <div className="flex items-center -space-x-1.5">
          {people.slice(0, 3).map((p) => (
            <Avatar key={p.id} name={p.name} color={p.color} size={24} />
          ))}
          {people.length > 3 && (
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink-200 text-[10px] font-bold text-ink-700 ring-2 ring-white">
              +{people.length - 3}
            </span>
          )}
        </div>
      );
    }
    case 'date': {
      const overdue = isOverdue(value);
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2 py-[3px] text-[11.5px] font-semibold',
            overdue ? 'bg-red-50 text-coral' : 'bg-ink-100 text-ink-700'
          )}
        >
          <CalendarDays className="h-3 w-3" />
          {formatDate(value)}
        </span>
      );
    }
    case 'numbers':
      return <span className="text-[13px] font-semibold tabular-nums text-ink-800">{Number(value).toLocaleString()}</span>;
    case 'checkbox':
      return value ? (
        <span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-md bg-leaf text-white">
          <Check className="h-3 w-3" strokeWidth={3.5} />
        </span>
      ) : (
        <span className="inline-block h-[18px] w-[18px] rounded-md border border-ink-300 bg-white" />
      );
    case 'rating':
      return (
        <span className="inline-flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              className={cn('h-3.5 w-3.5', i <= Number(value) ? 'fill-sun text-sun' : 'text-ink-200')}
            />
          ))}
        </span>
      );
    case 'link': {
      const url = typeof value === 'object' ? value.url : String(value);
      const text = typeof value === 'object' ? value.text || url : url;
      return (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex max-w-full items-center gap-1.5 truncate text-[12.5px] font-semibold text-brand-600 hover:underline"
        >
          <Link2 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{text}</span>
        </a>
      );
    }
    case 'long_text':
      return <span className="line-clamp-2 text-[13px] text-ink-700">{String(value)}</span>;
    default:
      return <span className="truncate text-[13px] text-ink-800">{String(value)}</span>;
  }
}

/* -------------------------------- icon map -------------------------------- */

export const COLUMN_ICONS: Record<string, any> = {
  text: Type,
  long_text: AlignLeft,
  status: CircleDot,
  person: UserRound,
  date: CalendarDays,
  numbers: Hash,
  checkbox: Check,
  dropdown: ChevronDown,
  rating: Star,
  link: Link2,
};

export const COLUMN_TYPE_NAMES: Record<string, string> = {
  text: 'Text',
  long_text: 'Long text',
  status: 'Status',
  person: 'Person',
  date: 'Date',
  numbers: 'Numbers',
  checkbox: 'Checkboxes',
  dropdown: 'Dropdown',
  rating: 'Rating',
  link: 'Link',
};

/* -------------------------------- cell editor ------------------------------ */

export function CellEditor({
  column,
  value,
  members,
  onChange,
  onClose,
  anchor,
}: {
  column: Column;
  value: any;
  members: User[];
  onChange: (v: any) => void;
  onClose: () => void;
  anchor: HTMLElement | null;
}) {
  const [draft, setDraft] = useState<any>(value);

  useEffect(() => setDraft(value), [value]);

  const commit = (v: any) => {
    onChange(v);
    onClose();
  };

  const labels = column.settings?.labels || [];

  const body = () => {
    switch (column.type) {
      case 'status':
      case 'dropdown':
        return (
          <div className="max-h-64 overflow-y-auto app-scroll">
            {labels.map((l: any) => (
              <button
                key={l.title}
                onClick={() => commit(l.title)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-ink-50"
              >
                <span className="h-3 w-3 rounded-full" style={{ background: l.color }} />
                <span className="flex-1 text-[13px] font-semibold text-ink-800">{l.title}</span>
                {draft === l.title && <Check className="h-4 w-4 text-brand-500" />}
              </button>
            ))}
            <button
              onClick={() => commit(null)}
              className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-ink-200 px-2.5 py-2 text-left text-[13px] font-semibold text-ink-500 hover:bg-ink-50"
            >
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
        );

      case 'person': {
        const selected: string[] = Array.isArray(draft) ? draft : draft ? [draft] : [];
        return (
          <div className="max-h-64 overflow-y-auto app-scroll">
            {members.map((m) => {
              const on = selected.includes(m.id);
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    const next = on ? selected.filter((x) => x !== m.id) : [...selected, m.id];
                    setDraft(next.length ? next : null);
                    onChange(next.length ? next : null);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-ink-50"
                >
                  <Avatar name={m.name} color={m.color} size={22} />
                  <span className="flex-1 truncate text-[13px] font-semibold text-ink-800">{m.name}</span>
                  {on && <Check className="h-4 w-4 text-brand-500" />}
                </button>
              );
            })}
            <button
              onClick={() => {
                setDraft(null);
                onChange(null);
              }}
              className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-ink-200 px-2.5 py-2 text-left text-[13px] font-semibold text-ink-500 hover:bg-ink-50"
            >
              <X className="h-3.5 w-3.5" /> Clear
            </button>
          </div>
        );
      }

      case 'checkbox':
        return (
          <button
            onClick={() => commit(!draft)}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-ink-50"
          >
            <span
              className={cn(
                'flex h-5 w-5 items-center justify-center rounded-md border-2',
                draft ? 'border-leaf bg-leaf text-white' : 'border-ink-300'
              )}
            >
              {draft && <Check className="h-3.5 w-3.5" strokeWidth={3.5} />}
            </span>
            <span className="text-[13px] font-semibold text-ink-800">{draft ? 'Checked' : 'Unchecked'}</span>
          </button>
        );

      case 'rating':
        return (
          <div className="flex items-center justify-center gap-1.5 py-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <button key={i} onClick={() => commit(i)}>
                <Star
                  className={cn(
                    'h-7 w-7 transition-transform hover:scale-110',
                    i <= Number(draft || 0) ? 'fill-sun text-sun' : 'text-ink-200'
                  )}
                />
              </button>
            ))}
          </div>
        );

      case 'date':
        return (
          <input
            type="date"
            autoFocus
            value={draft ? String(draft).slice(0, 10) : ''}
            onChange={(e) => commit(e.target.value ? new Date(e.target.value).toISOString() : null)}
            className="h-10 w-full rounded-lg border border-ink-200 px-3 text-[13px] focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
          />
        );

      case 'numbers':
        return (
          <input
            type="number"
            autoFocus
            value={draft ?? ''}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit(draft === '' ? null : Number(draft))}
            onBlur={() => commit(draft === '' ? null : Number(draft))}
            className="h-10 w-full rounded-lg border border-ink-200 px-3 text-[13px] focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
          />
        );

      case 'link':
        return (
          <div className="space-y-2">
            <input
              autoFocus
              placeholder="Title"
              value={draft?.text || ''}
              onChange={(e) => setDraft({ ...(draft || {}), text: e.target.value })}
              className="h-10 w-full rounded-lg border border-ink-200 px-3 text-[13px] focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            />
            <input
              placeholder="https://..."
              value={draft?.url || ''}
              onChange={(e) => setDraft({ ...(draft || {}), url: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && commit(draft)}
              className="h-10 w-full rounded-lg border border-ink-200 px-3 text-[13px] focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            />
            <button
              onClick={() => commit(draft)}
              className="w-full rounded-lg bg-brand-500 px-3 py-1.5 text-[12.5px] font-bold text-white hover:bg-brand-600"
            >
              Save
            </button>
          </div>
        );

      case 'long_text':
        return (
          <div className="space-y-2">
            <textarea
              autoFocus
              rows={5}
              value={draft || ''}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commit(draft);
              }}
              className="w-full resize-none rounded-lg border border-ink-200 p-3 text-[13px] focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => commit(draft)}
                className="rounded-lg bg-brand-500 px-3 py-1.5 text-[12.5px] font-bold text-white hover:bg-brand-600"
              >
                Save
              </button>
              <button
                onClick={onClose}
                className="rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-ink-500 hover:bg-ink-100"
              >
                Cancel
              </button>
            </div>
          </div>
        );

      default:
        return (
          <input
            autoFocus
            value={draft ?? ''}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit(draft)}
            onBlur={() => commit(draft)}
            className="h-10 w-full rounded-lg border border-ink-200 px-3 text-[13px] focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
          />
        );
    }
  };

  return (
    <Popover anchor={anchor} onClose={onClose} width={column.type === 'status' ? 240 : 280}>
      <p className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wider text-ink-400">{column.title}</p>
      {body()}
    </Popover>
  );
}
