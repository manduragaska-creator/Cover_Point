import { Link } from 'react-router-dom';
import { useState } from 'react';
import { ChevronDown, Menu as MenuIcon, X, ArrowRight } from 'lucide-react';
import { Logo, Button } from '../ui';
import { cn } from '../../lib/utils';

const PLATFORM_LINKS = [
  { title: 'Dashboards & reporting', desc: 'See every project at a glance', icon: '📊', color: '#6161FF', to: '/signup' },
  { title: 'Automations', desc: 'Let the busywork run itself', icon: '⚡', color: '#FFCB00', to: '/signup' },
  { title: 'Forms', desc: 'Collect answers from anyone', icon: '📝', color: '#00C875', to: '/signup' },
  { title: 'Docs', desc: 'Write it down, together', icon: '📄', color: '#9B51E0', to: '/signup' },
  { title: 'Integrations', desc: 'Connect 200+ apps', icon: '🔌', color: '#579BFC', to: '/app/integrations' },
  { title: 'AI agents', desc: 'Build teammates that work', icon: '🤖', color: '#FF3D57', to: '/signup' },
];

const PRODUCT_LINKS = [
  { title: 'Work management', desc: 'Projects & tasks', icon: '🎯', color: '#6161FF', to: '/signup' },
  { title: 'CRM', desc: 'Customer-facing teams', icon: '🤝', color: '#00C875', to: '/signup' },
  { title: 'Dev', desc: 'Product & engineering', icon: '💻', color: '#037DA4', to: '/signup' },
  { title: 'Service', desc: 'IT & support desks', icon: '🎧', color: '#FF642E', to: '/signup' },
  { title: 'Campaigns', desc: 'Email marketing', icon: '📣', color: '#A25DDC', to: '/signup' },
];

const RESOURCES_LINKS = [
  { title: 'Templates', desc: 'Start from a proven board', icon: '🧩', color: '#FFCB00', to: '/templates' },
  { title: 'Customer stories', desc: 'How great teams use it', icon: '⭐', color: '#00C875', to: '/signup' },
  { title: 'Help center', desc: 'Answers, guides, videos', icon: '💡', color: '#579BFC', to: '/signup' },
  { title: 'Developer platform', desc: 'Build your own apps', icon: '🛠️', color: '#9B51E0', to: '/signup' },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState<string | null>(null);

  const navItems = [
    { label: 'Platform', links: PLATFORM_LINKS, to: '/signup' },
    { label: 'Products', links: PRODUCT_LINKS, to: '/signup' },
    { label: 'Solutions', links: PRODUCT_LINKS, to: '/signup' },
    { label: 'Resources', links: RESOURCES_LINKS, to: '/templates' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-ink-100 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center gap-6 px-5 lg:px-8">
        <Link to="/" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => (
            <div key={item.label} className="relative" onMouseEnter={() => setMega(item.label)} onMouseLeave={() => setMega(null)}>
              <button
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-[14px] font-semibold text-ink-700 transition-colors hover:text-ink-900"
                onClick={() => setMega(mega === item.label ? null : item.label)}
              >
                {item.label}
                <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', mega === item.label && 'rotate-180')} />
              </button>
              {mega === item.label && (
                <div className="absolute left-1/2 top-full z-50 w-[560px] -translate-x-1/2 pt-3">
                  <div className="grid grid-cols-2 gap-1 rounded-2xl border border-ink-200 bg-white p-2.5 shadow-pop animate-scale-in">
                    {item.links.map((l) => (
                      <Link
                        key={l.title}
                        to={l.to}
                        onClick={() => setMega(null)}
                        className="flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-ink-50"
                      >
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[16px]"
                          style={{ background: `${l.color}18` }}
                        >
                          {l.icon}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-bold text-ink-900">{l.title}</span>
                          <span className="block text-xs text-ink-500">{l.desc}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <Link to="/login" className="px-3 py-2 text-[14px] font-semibold text-ink-700 hover:text-ink-900">
            Log in
          </Link>
          <Link to="/signup">
            <Button size="sm" className="px-4">
              Get started
            </Button>
          </Link>
        </div>

        <button
          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-700 hover:bg-ink-100 lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ink-100 bg-white px-5 py-4 lg:hidden">
          <div className="space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[15px] font-semibold text-ink-800 hover:bg-ink-50"
              >
                {item.label}
                <ArrowRight className="h-4 w-4 text-ink-400" />
              </Link>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Link to="/login" className="flex-1">
              <Button variant="secondary" className="w-full">
                Log in
              </Button>
            </Link>
            <Link to="/signup" className="flex-1">
              <Button className="w-full">Get started</Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
