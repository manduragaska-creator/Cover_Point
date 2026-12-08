import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from './api';
import type { User, Workspace } from './types';
import { useAuth } from './auth';

interface WorkspaceState {
  workspaces: Workspace[];
  workspace: Workspace | null;
  members: User[];
  loading: boolean;
  switchWorkspace: (id: string) => void;
  refreshWorkspaces: () => Promise<void>;
  refreshMembers: () => Promise<void>;
  workspaceId: string | null;
  /** Role the signed in user holds in the active workspace. */
  role: string | null;
  isAdmin: boolean;
  canEdit: boolean;
}

const WorkspaceContext = createContext<WorkspaceState>(null as unknown as WorkspaceState);
const STORAGE_KEY = 'abella_workspace';

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  const [activeId, setActiveId] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const [loading, setLoading] = useState(true);

  const refreshWorkspaces = async (): Promise<void> => {
    const res = await api.get<{ workspaces: Workspace[] }>('/workspaces');
    setWorkspaces(res.workspaces);
    setActiveId((prev) => {
      if (prev && res.workspaces.some((w) => w.id === prev)) return prev;
      return res.workspaces[0]?.id ?? null;
    });
  };

  const refreshMembers = async () => {
    const wsId = localStorage.getItem(STORAGE_KEY);
    if (!wsId) return;
    const res = await api.get<{ users: User[] }>(`/users?workspaceId=${wsId}`);
    setMembers(res.users);
  };

  useEffect(() => {
    if (!user) {
      setWorkspaces([]);
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        await refreshWorkspaces();
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (activeId) {
      localStorage.setItem(STORAGE_KEY, activeId);
      refreshMembers().catch(() => undefined);
    }
  }, [activeId]);

  const value = useMemo<WorkspaceState>(
    () => ({
      workspaces,
      workspace: workspaces.find((w) => w.id === activeId) ?? null,
      members,
      loading,
      workspaceId: activeId,
      role: workspaces.find((w) => w.id === activeId)?.role ?? null,
      isAdmin: workspaces.find((w) => w.id === activeId)?.role === 'admin',
      canEdit: ['admin', 'member'].includes(workspaces.find((w) => w.id === activeId)?.role || ''),
      switchWorkspace: (id: string) => setActiveId(id),
      refreshWorkspaces,
      refreshMembers,
    }),
    [workspaces, members, loading, activeId]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
