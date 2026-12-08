import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, Search, Plus, Star, Trash2, Copy } from 'lucide-react';
import { api } from '../../lib/api';
import { useWorkspace } from '../../lib/workspace';
import { Button, Input, EmptyState, Spinner, useToast } from '../../components/ui';
import { cn } from '../../lib/utils';

export default function Boards() {
  const { workspace } = useWorkspace();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'boards' | 'templates'>('boards');

  const { data, isLoading } = useQuery({
    queryKey: ['boards', workspace?.id],
    queryFn: () => api.get<{ boards: any[] }>(`/boards?workspaceId=${workspace?.id}`),
    enabled: !!workspace,
  });

  const { data: tplData } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.get<{ templates: any[] }>('/templates'),
    enabled: tab === 'templates',
  });

  const boards = (data?.boards || []).filter((b: any) => b.name.toLowerCase().includes(q.toLowerCase()));

  const createFromTemplate = async (template: any) => {
    try {
      const res = await api.post<{ board: any }>('/boards', {
        workspaceId: workspace?.id,
        name: template.name,
        icon: template.icon,
        color: template.color,
        templateId: template.id,
      });
      toast.push({ title: 'Board created from template', description: res.board.name, tone: 'success' });
      window.location.href = `/app/boards/${res.board.id}`;
    } catch (e: any) {
      toast.push({ title: 'Could not create board', description: e.message, tone: 'error' });
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] p-5 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">Boards</h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Every workflow in {workspace?.name}, in one place.
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search boards"
            className="w-[240px] pl-9"
          />
        </div>
      </div>

      <div className="mt-6 flex gap-1 border-b border-ink-200">
        {(
          [
            ['boards', 'All boards'],
            ['templates', 'Templates'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'relative px-4 py-2.5 text-[13.5px] font-bold transition-colors',
              tab === key ? 'text-brand-600' : 'text-ink-500 hover:text-ink-800'
            )}
          >
            {label}
            {tab === key && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand-500" />}
          </button>
        ))}
      </div>

      {tab === 'boards' && (
        <>
          {isLoading ? (
            <div className="flex justify-center py-20">
              <Spinner className="text-ink-400" />
            </div>
          ) : boards.length === 0 ? (
            <EmptyState
              icon={<LayoutGrid className="h-6 w-6" />}
              title="No boards found"
              description="Create a board from scratch or start with a template."
              action={
                <Button onClick={() => setTab('templates')}>
                  <Plus className="h-4 w-4" />
                  Browse templates
                </Button>
              }
            />
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {boards.map((b: any) => (
                <div
                  key={b.id}
                  className="group relative overflow-hidden rounded-2xl border border-ink-200 bg-white transition-all hover:-translate-y-1 hover:shadow-card"
                >
                  <Link to={`/app/boards/${b.id}`} className="block p-5">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-[20px]"
                        style={{ background: `${b.color}18` }}
                      >
                        {b.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-bold text-ink-900">{b.name}</p>
                        <p className="text-[12px] text-ink-400">
                          {b.item_count} items · {b.group_count} groups
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-2 text-[13px] text-ink-500">
                      {b.description || 'No description'}
                    </p>
                  </Link>
                  <div className="absolute right-3 top-3 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      onClick={async () => {
                        await api.post(`/boards/${b.id}/star`);
                        window.location.reload();
                      }}
                      className="rounded-lg bg-white/90 p-1.5 text-ink-400 shadow-sm hover:text-sun"
                      title="Favorite"
                    >
                      <Star className={cn('h-3.5 w-3.5', b.starred && 'fill-sun text-sun')} />
                    </button>
                    <button
                      onClick={async () => {
                        await api.post(`/boards/${b.id}/duplicate`);
                        window.location.reload();
                      }}
                      className="rounded-lg bg-white/90 p-1.5 text-ink-400 shadow-sm hover:text-brand-600"
                      title="Duplicate"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete "${b.name}"?`)) return;
                        await api.del(`/boards/${b.id}`);
                        window.location.reload();
                      }}
                      className="rounded-lg bg-white/90 p-1.5 text-ink-400 shadow-sm hover:text-coral"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'templates' && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(tplData?.templates || []).map((t: any) => (
            <div
              key={t.id}
              className="group overflow-hidden rounded-2xl border border-ink-200 bg-white transition-all hover:-translate-y-1 hover:shadow-card"
            >
              <div
                className="h-1.5"
                style={{ background: `linear-gradient(90deg, ${t.color}, ${t.accent})` }}
              />
              <div className="p-5">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-[20px]"
                    style={{ background: `${t.color}18` }}
                  >
                    {t.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-bold text-ink-900">{t.name}</p>
                    <p className="text-[12px] font-semibold text-ink-400">{t.category}</p>
                  </div>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-ink-500">{t.description}</p>
                <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={() => createFromTemplate(t)}>
                  <Plus className="h-3.5 w-3.5" />
                  Use this template
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
