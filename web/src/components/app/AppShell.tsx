import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CreateBoardModal } from './CreateBoardModal';
import { useWorkspace } from '../../lib/workspace';

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [creating, setCreating] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const { workspace } = useWorkspace();
  const navigate = useNavigate();

  return (
    <div className="flex h-screen overflow-hidden bg-ink-50">
      {/* desktop sidebar */}
      <div className="relative hidden lg:block">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      </div>

      {/* mobile drawer */}
      {mobileNav && (
        <>
          <div
            className="fixed inset-0 z-[80] bg-ink-900/50 backdrop-blur-[2px] lg:hidden"
            onClick={() => setMobileNav(false)}
          />
          <div className="fixed inset-y-0 left-0 z-[85] shadow-2xl lg:hidden">
            <Sidebar collapsed={false} onToggle={() => setMobileNav(false)} />
          </div>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onCreateBoard={() => setCreating(true)} onOpenNav={() => setMobileNav(true)} />
        <main className="app-scroll min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      <CreateBoardModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          navigate(`/app/boards/${id}`);
        }}
        workspaceId={workspace?.id}
      />
    </div>
  );
}
