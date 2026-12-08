import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Modal, Button, Input, Field, useToast } from '../ui';
import { cn } from '../../lib/utils';

const ICONS = ['🗂️', '🎯', '💻', '📣', '🎨', '📊', '💰', '🚀', '🧠', '🗓️', '🔄', '🧑‍💼', '🎧', '📝', '⚡', '🏗️'];
const COLORS = ['#6161FF', '#00C875', '#FF642E', '#FDAB3D', '#A25DDC', '#037DA4', '#E2445C', '#00854D'];

export function CreateBoardModal({
  open,
  onClose,
  onCreated,
  workspaceId,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
  workspaceId?: string;
}) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🗂️');
  const [color, setColor] = useState('#6161FF');
  const [templateId, setTemplateId] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setIcon('🗂️');
      setColor('#6161FF');
      setTemplateId('');
    }
  }, [open]);

  const { data } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.get<{ templates: any[] }>('/templates'),
    enabled: open,
  });

  const submit = async () => {
    if (!name.trim() || !workspaceId) return;
    setBusy(true);
    try {
      const res = await api.post<{ board: any }>('/boards', {
        workspaceId,
        name: name.trim(),
        icon,
        color,
        ...(templateId ? { templateId } : {}),
      });
      toast.push({ title: 'Board created', description: res.board.name, tone: 'success' });
      onCreated(res.board.id);
    } catch (e: any) {
      toast.push({ title: 'Could not create board', description: e.message, tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create a new board" width="max-w-xl">
      <div className="space-y-5">
        <Field label="Board name">
          <Input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Website Redesign"
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </Field>

        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink-700">Icon</p>
          <div className="flex flex-wrap gap-1.5">
            {ICONS.map((ic) => (
              <button
                key={ic}
                onClick={() => setIcon(ic)}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-lg text-[17px] transition-colors',
                  icon === ic ? 'bg-brand-500 ring-2 ring-brand-200' : 'bg-ink-100 hover:bg-ink-200'
                )}
              >
                {ic}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink-700">Colour</p>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={cn(
                  'h-8 w-8 rounded-full transition-transform',
                  color === c ? 'scale-110 ring-2 ring-offset-2 ring-ink-300' : 'hover:scale-105'
                )}
                style={{ background: c }}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[13px] font-semibold text-ink-700">Start from a template</p>
          <div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto app-scroll sm:grid-cols-2">
            <button
              onClick={() => setTemplateId('')}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors',
                templateId === '' ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:bg-ink-50'
              )}
            >
              <span className="text-[18px]">✨</span>
              <span>
                <span className="block text-[13px] font-bold text-ink-900">Blank board</span>
                <span className="block text-[11.5px] text-ink-500">Start from scratch</span>
              </span>
            </button>
            {(data?.templates || []).map((t) => (
              <button
                key={t.id}
                onClick={() => setTemplateId(t.id)}
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border p-3 text-left transition-colors',
                  templateId === t.id ? 'border-brand-500 bg-brand-50' : 'border-ink-200 hover:bg-ink-50'
                )}
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[16px]"
                  style={{ background: `${t.color}18` }}
                >
                  {t.icon}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-bold text-ink-900">{t.name}</span>
                  <span className="block truncate text-[11.5px] text-ink-500">{t.category}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || !name.trim()}>
            {busy ? 'Creating...' : 'Create board'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
