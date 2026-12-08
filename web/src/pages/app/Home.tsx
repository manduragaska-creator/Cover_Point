import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell as ReCell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  LayoutGrid,
  Plus,
  ArrowUpRight,
  Activity as ActivityIcon,
  CheckCircle2,
  AlertTriangle,
  Users,
  ListTodo,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useWorkspace } from '../../lib/workspace';
import { useAuth } from '../../lib/auth';
import { Button, Avatar, ProgressBar, Spinner, EmptyState, Tag } from '../../components/ui';
import { cn, relativeTime } from '../../lib/utils';
import type { DashboardData } from '../../lib/types';

const PIE_COLORS = ['#6161FF', '#00C875', '#FDAB3D', '#FF642E', '#A25DDC', '#037DA4', '#E2445C', '#C4C4C4'];

export default function Home() {
  const { workspace } = useWorkspace();
  const { user } = useAuth();
  const [range, setRange] = useState('30');

  const { data: dash, isLoading } = useQuery({
    queryKey: ['dashboard', workspace?.id],
    queryFn: () => api.get<DashboardData>(`/dashboard?workspaceId=${workspace?.id}`),
    enabled: !!workspace,
  });

  const { data: boardsData } = useQuery({
    queryKey: ['boards', workspace?.id],
    queryFn: () => api.get<{ boards: any[] }>(`/boards?workspaceId=${workspace?.id}`),
    enabled: !!workspace,
  });

  if (!workspace) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner className="text-ink-400" />
      </div>
    );
  }

  const boards = boardsData?.boards || [];

  return (
    <div className="mx-auto max-w-[1400px] p-5 lg:p-8">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">
            Good {greeting()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Here's what's moving across {workspace.name} today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-ink-200 bg-white p-0.5">
            {['7', '30', '90'].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-[12px] font-bold transition-colors',
                  range === r ? 'bg-ink-900 text-white' : 'text-ink-500 hover:bg-ink-100'
                )}
              >
                {r}d
              </button>
            ))}
          </div>
          <Link to="/app/boards">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              New board
            </Button>
          </Link>
        </div>
      </div>

      {/* stats */}
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<ListTodo className="h-4 w-4" />}
          label="Items tracked"
          value={dash?.stats.items ?? 0}
          color="#6161FF"
        />
        <StatCard
          icon={<CheckCircle2 className="h-4 w-4" />}
          label="Completed"
          value={dash?.stats.done ?? 0}
          color="#00C875"
        />
        <StatCard
          icon={<AlertTriangle className="h-4 w-4" />}
          label="Overdue"
          value={dash?.stats.overdue ?? 0}
          color="#E2445C"
        />
        <StatCard
          icon={<Users className="h-4 w-4" />}
          label="Collaborators"
          value={dash?.stats.members ?? 0}
          color="#FF642E"
        />
      </div>

      {/* charts + boards */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          {/* board progress */}
          <section className="rounded-2xl border border-ink-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-extrabold">Board progress</h2>
              <Link to="/app/boards" className="inline-flex items-center gap-1 text-[12.5px] font-bold text-brand-600 hover:underline">
                All boards <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="flex justify-center py-12">
                <Spinner className="text-ink-400" />
              </div>
            ) : (dash?.boardProgress?.length ? (
              <div className="mt-4 space-y-3.5">
                {dash!.boardProgress.map((b) => (
                  <Link key={b.id} to={`/app/boards/${b.id}`} className="group block">
                    <div className="flex items-center gap-3">
                      <span className="text-[15px]">{b.icon}</span>
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-ink-800 group-hover:text-brand-600">
                        {b.name}
                      </span>
                      <span className="text-[12px] font-bold text-ink-400">
                        {b.done}/{b.total}
                      </span>
                      <span className="w-10 text-right text-[12.5px] font-extrabold text-ink-700">{b.percent}%</span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar percent={b.percent} color={b.color} />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<LayoutGrid className="h-6 w-6" />}
                title="No boards yet"
                description="Create your first board to start tracking work."
              />
            ))}
          </section>

          {/* boards grid */}
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-extrabold">Your boards</h2>
              <Link to="/app/boards" className="text-[12.5px] font-bold text-brand-600 hover:underline">
                View all
              </Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {boards.slice(0, 6).map((b) => (
                <Link
                  key={b.id}
                  to={`/app/boards/${b.id}`}
                  className="group rounded-2xl border border-ink-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:shadow-card"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-[20px]">{b.icon}</span>
                    <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-ink-900 group-hover:text-brand-600">
                      {b.name}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[12.5px] text-ink-500">
                    {b.description || 'No description'}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-[11.5px] font-semibold text-ink-400">
                    <span>{b.item_count} items</span>
                    <span>·</span>
                    <span>{b.group_count} groups</span>
                  </div>
                </Link>
              ))}
              {!boards.length && (
                <div className="col-span-full rounded-2xl border border-dashed border-ink-300 p-10 text-center">
                  <p className="text-[14px] font-semibold text-ink-500">No boards yet. Create your first one.</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* right column */}
        <div className="space-y-6">
          {/* status donut */}
          <section className="rounded-2xl border border-ink-200 bg-white p-5">
            <h2 className="text-[15px] font-extrabold">Status breakdown</h2>
            {dash?.statusBreakdown?.length ? (
              <>
                <div className="mt-3 h-[190px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dash.statusBreakdown}
                        dataKey="count"
                        nameKey="label"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {dash.statusBreakdown.map((_, i) => (
                          <ReCell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: 12,
                          border: '1px solid #EAECF0',
                          fontSize: 12,
                          boxShadow: '0 8px 28px rgba(16,24,40,.14)',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-1.5">
                  {dash.statusBreakdown.slice(0, 6).map((s, i) => (
                    <div key={s.label} className="flex items-center gap-2 text-[12.5px]">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="flex-1 truncate font-medium text-ink-600">{s.label}</span>
                      <span className="font-bold text-ink-900">{s.count}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="py-10 text-center text-[13px] text-ink-400">No status data yet.</p>
            )}
          </section>

          {/* workload */}
          <section className="rounded-2xl border border-ink-200 bg-white p-5">
            <h2 className="text-[15px] font-extrabold">Workload</h2>
            <p className="mt-0.5 text-[12.5px] text-ink-500">Items assigned per person</p>
            {dash?.workload?.length ? (
              <div className="mt-4 h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dash.workload} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2F4F7" />
                    <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: '#667085' }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10.5, fill: '#667085' }} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: '#F9FAFB' }}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #EAECF0',
                        fontSize: 12,
                        boxShadow: '0 8px 28px rgba(16,24,40,.14)',
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={34}>
                      {dash.workload.map((w) => (
                        <ReCell key={w.userId} fill={w.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="py-10 text-center text-[13px] text-ink-400">No assignments yet.</p>
            )}
          </section>

          {/* activity */}
          <section className="rounded-2xl border border-ink-200 bg-white p-5">
            <h2 className="text-[15px] font-extrabold">Recent activity</h2>
            <div className="mt-3 space-y-3">
              {(dash?.activity || []).slice(0, 8).map((a) => (
                <div key={a.id} className="flex items-start gap-2.5">
                  <Avatar name={a.user_name || 'Abella'} color={a.user_color} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] leading-snug text-ink-700">
                      <span className="font-bold text-ink-900">{a.user_name || 'Abella'}</span>{' '}
                      {a.type.replace(/_/g, ' ')}
                      {a.item_name && <span className="font-semibold"> {a.item_name}</span>}
                    </p>
                    <p className="text-[11px] text-ink-400">
                      {relativeTime(a.created_at)}
                      {a.board_name ? ` · ${a.board_name}` : ''}
                    </p>
                  </div>
                </div>
              ))}
              {(!dash?.activity || dash.activity.length === 0) && (
                <p className="py-6 text-center text-[13px] text-ink-400">Nothing happening yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-ink-200 bg-white p-5">
      <div className="flex items-center gap-2.5">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
          style={{ background: color }}
        >
          {icon}
        </span>
        <span className="text-[13px] font-semibold text-ink-500">{label}</span>
      </div>
      <p className="mt-3 text-[30px] font-extrabold leading-none tracking-[-0.02em] text-ink-900">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}
