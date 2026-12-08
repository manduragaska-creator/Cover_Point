import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Zap, Trash2, Plus, ArrowUpRight } from 'lucide-react';
import { api } from '../../lib/api';
import { useWorkspace } from '../../lib/workspace';
import { Button, EmptyState, Spinner, useToast, IconButton, Modal, Field, Input, Select } from '../../components/ui';
import { canEdit as canEditRole } from '../../lib/permissions';
import { cn } from '../../lib/utils';

const ACTION_LABELS: Record<string, string> = {
  set_status: 'set the status',
  set_cell: 'update a column',
  assign: 'assign an owner',
  move_group: 'move the item to another group',
  notify: 'notify the team',
};

export default function Automations() {
  const { workspace, role } = useWorkspace();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const readOnly = !canEditRole(role);

  const { data: boardsData, isLoading } = useQuery({
    queryKey: ['boards-full', workspace?.id],
    queryFn: () => api.get<{ boards: any[] }>(`/boards?workspaceId=${workspace?.id}&full=1`),
    enabled: !!workspace,
  });
  const boards = boardsData?.boards || [];

  const { data: autoData } = useQuery({
    queryKey: ['all-automations', workspace?.id],
    queryFn: async () => {
      const list = boardsData?.boards || [];
      const results = await Promise.all(
        list.map(async (b: any) => {
          const res = await api.get<{ automations: any[] }>(`/boards/${b.id}/automations`);
          return res.automations.map((a: any) => ({ ...a, board: b }));
        })
      );
      return results.flat();
    },
    enabled: !!boardsData && (boardsData?.boards?.length || 0) > 0,
  });

  const automations = autoData || [];

  const toggle = async (a: any) => {
    await api.patch(`/automations/${a.id}`, { enabled: !a.enabled });
    queryClient.invalidateQueries({ queryKey: ['all-automations'] });
    queryClient.invalidateQueries({ queryKey: ['automations', a.board_id] });
  };

  const remove = async (a: any) => {
    await api.del(`/automations/${a.id}`);
    queryClient.invalidateQueries({ queryKey: ['all-automations'] });
    toast.push({ title: 'Automation deleted', description: a.name });
  };
  const active = automations.filter((a) => a.enabled).length;

  return (
    <div className="mx-auto max-w-[1000px] p-5 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">Automations</h1>
          <p className="mt-1 text-[14px] text-ink-500">
            {automations.length
              ? `${active} of ${automations.length} rules running across ${boards?.length || 0} boards.`
              : 'Let the busywork run itself across every board.'}
          </p>
        </div>
        <Button onClick={() => setCreating(true)} disabled={readOnly}>
          <Plus className="h-4 w-4" />
          New automation
        </Button>
      </div>

      {readOnly && (
        <p className="mt-4 rounded-xl bg-ink-100 px-4 py-3 text-[13px] text-ink-600">
          You are viewing automations as a <span className="font-bold text-ink-800">Viewer</span>. Only members and
          admins can create, toggle or delete them.
        </p>
      )}

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spinner className="text-ink-400" />
        </div>
      ) : automations.length === 0 ? (
        <EmptyState
          icon={<Zap className="h-6 w-6" />}
          title="No automations yet"
          description="Create one on any board. When a status changes, move the card, update a column or notify the team automatically."
          action={<Button onClick={() => setCreating(true)}>Create automation</Button>}
        />
      ) : (
        <div className="mt-6 space-y-3">
          {automations.map((a) => (
            <div key={a.id} className="rounded-2xl border border-ink-200 bg-white p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sun/20 text-[17px]">
                  ⚡
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-bold text-ink-900">{a.name}</p>
                  <p className="mt-0.5 text-[12.5px] text-ink-500">
                    When <span className="font-bold text-ink-700">{a.trigger?.value || 'status changes'}</span> →{' '}
                    {(a.actions || []).map((act: any) => ACTION_LABELS[act.type] || act.type).join(', ') || 'no action'}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-600">
                    {a.board.icon} {a.board.name}
                    <ArrowUpRight className="h-3 w-3" />
                  </p>
                </div>
                <button
                  onClick={() => !readOnly && toggle(a)}
                  aria-label="Toggle automation"
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
                    a.enabled ? 'bg-brand-500' : 'bg-ink-300',
                    readOnly && 'pointer-events-none opacity-60'
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
                      a.enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
                    )}
                  />
                </button>
                <IconButton label="Delete automation" onClick={() => !readOnly && remove(a)} className={cn(readOnly && 'pointer-events-none opacity-40')}>
                  <Trash2 className="h-4 w-4 text-ink-400 hover:text-coral" />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateAutomationModal
        open={creating}
        onClose={() => setCreating(false)}
        boards={boards || []}
        onCreated={() => {
          setCreating(false);
          queryClient.invalidateQueries({ queryKey: ['all-automations'] });
          toast.push({ title: 'Automation created', tone: 'success' });
        }}
      />
    </div>
  );
}

function CreateAutomationModal({
  open,
  onClose,
  boards,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  boards: any[];
  onCreated: () => void;
}) {
  const [boardId, setBoardId] = useState('');
  const [statusColumnId, setStatusColumnId] = useState('');
  const [label, setLabel] = useState('');
  const [action, setAction] = useState('notify');
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();

  const board = boards.find((b) => b.id === boardId);

  const statusColumns = (board?.columns || []).filter((c: any) => c.type === 'status');

  const submit = async () => {
    if (!boardId || !statusColumnId || !label) return;
    setBusy(true);
    try {
      const actions: any[] =
        action === 'notify'
          ? [{ type: 'notify', title: 'Status changed', body: 'An item changed status.' }]
          : action === 'move_to_done'
          ? [
              {
                type: 'move_group',
                groupId: (board?.groups || []).find((g: any) => /done|shipped|complete/i.test(g.name))?.id,
              },
            ]
          : [{ type: 'set_status', columnId: statusColumnId, value: label }];

      await api.post(`/boards/${boardId}/automations`, {
        name: `When status becomes ${label}`,
        trigger: { type: 'status_change', columnId: statusColumnId, value: label },
        actions: actions.filter((a) => !a.groupId || a.groupId),
      });
      onCreated();
    } catch {
      /* handled by toast in parent */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New automation" width="max-w-md">
      <div className="space-y-4">
        <Field label="Board">
          <Select
            value={boardId}
            onChange={(v) => {
              setBoardId(v);
              setStatusColumnId('');
            }}
            placeholder="Choose a board..."
            options={boards.map((b) => ({ value: b.id, label: `${b.icon}  ${b.name}` }))}
          />
        </Field>

        <Field label="Status column">
          <Select
            value={statusColumnId}
            onChange={setStatusColumnId}
            placeholder="Choose a column..."
            options={statusColumns.map((c: any) => ({ value: c.id, label: c.title }))}
          />
        </Field>

        <Field label="When status is" hint="This is the value that triggers the rule.">
          <Select
            value={label}
            onChange={setLabel}
            placeholder="Choose a label..."
            options={(statusColumns.find((c: any) => c.id === statusColumnId)?.settings?.labels || []).map(
              (l: any) => ({ value: l.title, label: l.title })
            )}
          />
        </Field>

        <Field label="Then">
          <Select
            value={action}
            onChange={setAction}
            options={[
              { value: 'notify', label: 'Notify the team' },
              { value: 'move_to_done', label: 'Move the item to the Done group' },
              { value: 'set_status', label: 'Set the status again' },
            ]}
          />
        </Field>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || !boardId || !statusColumnId || !label}>
            {busy ? 'Creating...' : 'Create automation'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
