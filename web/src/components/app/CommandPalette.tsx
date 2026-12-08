import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { Search, LayoutGrid, CheckSquare, CornerDownLeft } from 'lucide-react';
import { api } from '../../lib/api';
import { useWorkspace } from '../../lib/workspace';
import { cn } from '../../lib/utils';

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [boards, setBoards] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [cursor, setCursor] = useState(0);
  const navigate = useNavigate();
  const { workspace } = useWorkspace();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open ? onClose() : undefined;
      }
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 30);
    else {
      setQ('');
      setCursor(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const run = async () => {
      if (!workspace) return;
      if (!q.trim()) {
        const res = await api.get<{ boards: any[] }>(`/boards?workspaceId=${workspace.id}`);
        if (!cancelled) setBoards(res.boards.slice(0, 6));
        setItems([]);
        return;
      }
      const res = await api.get<{ boards: any[]; items: any[] }>(
        `/search?q=${encodeURIComponent(q)}&workspaceId=${workspace.id}`
      );
      if (!cancelled) {
        setBoards(res.boards);
        setItems(res.items);
      }
    };
    const t = setTimeout(run, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, open, workspace]);

  const flat = useMemo(
    () => [
      ...boards.map((b) => ({ kind: 'board' as const, data: b })),
      ...items.map((i) => ({ kind: 'item' as const, data: i })),
    ],
    [boards, items]
  );

  if (!open) return null;

  const go = (entry: { kind: 'board' | 'item'; data: any }) => {
    if (entry.kind === 'board') navigate(`/app/boards/${entry.data.id}`);
    else navigate(`/app/boards/${entry.data.board_id}?item=${entry.data.id}`);
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[150] flex items-start justify-center px-4 pt-[12vh]">
      <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-[640px] animate-scale-in overflow-hidden rounded-2xl bg-white shadow-modal">
        <div className="flex items-center gap-3 border-b border-ink-200 px-4">
          <Search className="h-[18px] w-[18px] text-ink-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, flat.length - 1));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              }
              if (e.key === 'Enter' && flat[cursor]) go(flat[cursor]);
            }}
            placeholder="Search boards, items, people..."
            className="h-14 flex-1 bg-transparent text-[15px] text-ink-900 outline-none placeholder:text-ink-400"
          />
          <kbd className="rounded-md border border-ink-200 px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-400">ESC</kbd>
        </div>

        <div className="max-h-[52vh] overflow-y-auto app-scroll p-2">
          {flat.length === 0 && (
            <p className="px-3 py-10 text-center text-[13.5px] text-ink-400">No results for “{q}”</p>
          )}

          {boards.length > 0 && (
            <>
              <p className="px-2.5 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-ink-400">Boards</p>
              {boards.map((b, i) => (
                <button
                  key={b.id}
                  onMouseEnter={() => setCursor(i)}
                  onClick={() => go({ kind: 'board', data: b })}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors',
                    cursor === i ? 'bg-ink-100' : 'hover:bg-ink-50'
                  )}
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-100 text-[15px]">
                    {b.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-bold text-ink-900">{b.name}</span>
                    <span className="block truncate text-[12px] text-ink-500">
                      {b.item_count} items · {b.group_count} groups
                    </span>
                  </span>
                  <LayoutGrid className="h-4 w-4 text-ink-300" />
                </button>
              ))}
            </>
          )}

          {items.length > 0 && (
            <>
              <p className="px-2.5 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-ink-400">Items</p>
              {items.map((it, i) => {
                const idx = boards.length + i;
                return (
                  <button
                    key={it.id}
                    onMouseEnter={() => setCursor(idx)}
                    onClick={() => go({ kind: 'item', data: it })}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors',
                      cursor === idx ? 'bg-ink-100' : 'hover:bg-ink-50'
                    )}
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-500">
                      <CheckSquare className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-ink-900">{it.name}</span>
                      <span className="block truncate text-[12px] text-ink-500">{it.board_name}</span>
                    </span>
                    <CornerDownLeft className="h-4 w-4 text-ink-300" />
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
