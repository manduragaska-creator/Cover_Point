import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckSquare, Plus, ChevronRight } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useWorkspace } from '../../lib/workspace';
import { CellDisplay } from '../../components/board/Cells';
import { EmptyState, Spinner, Avatar } from '../../components/ui';
import { cn, relativeTime } from '../../lib/utils';
import type { Board } from '../../lib/types';

export default function MyWork() {
  const { user } = useAuth();
  const { workspace } = useWorkspace();
  const [done, setDone] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['boards-full', workspace?.id],
    queryFn: () => api.get<{ boards: Board[] }>(`/boards?workspaceId=${workspace?.id}&full=1`),
    enabled: !!workspace,
  });

  const boards = data?.boards || [];

  const mine = boards.flatMap((board) => {
    const personCols = (board.columns || []).filter((c) => c.type === 'person');
    return (board.items || [])
      .filter((item) =>
        personCols.some((c) => {
          const v = item.cells?.[c.id];
          const ids = Array.isArray(v) ? v : v ? [v] : [];
          return ids.includes(user?.id);
        })
      )
      .map((item) => ({ item, board }));
  });

  const isDoneItem = (item: any, board: Board) => {
    const statusCols = (board.columns || []).filter((c) => c.type === 'status');
    return statusCols.some((c) => {
      const v = item.cells?.[c.id];
      const label = typeof v === 'string' ? v : v?.title;
      return label && /^(done|complete|completed|closed)/i.test(label);
    });
  };

  const visible = mine.filter(({ item, board }) => (done ? isDoneItem(item, board) : !isDoneItem(item, board)));

  return (
    <div className="mx-auto max-w-[1000px] p-5 lg:p-8">
      <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">My work</h1>
      <p className="mt-1 text-[14px] text-ink-500">Everything assigned to you across every board.</p>

      <div className="mt-6 flex gap-1 border-b border-ink-200">
        {(
          [
            [false, 'To do'],
            [true, 'Completed'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={String(key)}
            onClick={() => setDone(key)}
            className={cn(
              'relative px-4 py-2.5 text-[13.5px] font-bold transition-colors',
              done === key ? 'text-brand-600' : 'text-ink-500 hover:text-ink-800'
            )}
          >
            {label}
            <span className="ml-1.5 rounded-full bg-ink-100 px-1.5 py-0.5 text-[11px] font-black text-ink-600">
              {mine.filter(({ item, board }) => (key ? isDoneItem(item, board) : !isDoneItem(item, board))).length}
            </span>
            {done === key && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-500" />}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner className="text-ink-400" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title={done ? 'Nothing completed yet' : 'You have no open tasks'}
          description="Items assigned to you will show up here."
        />
      ) : (
        <div className="mt-5 space-y-2">
          {visible.map(({ item, board }) => {
            const statusCol = board.columns.find((c) => c.type === 'status');
            const dateCol = board.columns.find((c) => c.type === 'date');
            return (
              <Link
                key={`${board.id}-${item.id}`}
                to={`/app/boards/${board.id}?item=${item.id}`}
                className="flex items-center gap-4 rounded-2xl border border-ink-200 bg-white px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:shadow-card"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
                  {board.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-bold text-ink-900">{item.name}</p>
                  <p className="mt-0.5 truncate text-[12.5px] text-ink-500">
                    {board.name} · {board.groups.find((g) => g.id === item.group_id)?.name}
                  </p>
                </div>
                <div className="hidden items-center gap-2 sm:flex">
                  {statusCol && (
                    <CellDisplay column={statusCol} value={item.cells?.[statusCol.id]} members={board.members} />
                  )}
                  {dateCol && (
                    <CellDisplay column={dateCol} value={item.cells?.[dateCol.id]} members={board.members} />
                  )}
                </div>
                <span className="hidden text-[11.5px] text-ink-400 md:block">{relativeTime(item.updated_at)}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-300" />
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
