import { useState } from 'react';
import { Search, Plug, Check } from 'lucide-react';
import { Button, Input, Tag } from '../../components/ui';
import { cn } from '../../lib/utils';

const APPS = [
  { name: 'Slack', desc: 'Turn messages into tasks and send board updates to channels.', icon: '💬', color: '#4A154B', cat: 'Communication' },
  { name: 'Google Drive', desc: 'Attach files to any item and keep documents in sync.', icon: '📁', color: '#0F9D58', cat: 'Productivity' },
  { name: 'GitHub', desc: 'Link pull requests, issues and commits to your board.', icon: '🐙', color: '#24292F', cat: 'Development' },
  { name: 'Salesforce', desc: 'Sync opportunities, accounts and contacts in real time.', icon: '☁️', color: '#00A1E0', cat: 'CRM' },
  { name: 'HubSpot', desc: 'Keep your pipeline and marketing campaigns aligned.', icon: '🧲', color: '#FF7A59', cat: 'CRM' },
  { name: 'Microsoft Teams', desc: 'Bring status updates straight into your team channels.', icon: '👥', color: '#6264A7', cat: 'Communication' },
  { name: 'Jira', desc: 'Mirror issues and sprints into your planning board.', icon: '🎫', color: '#2684FF', cat: 'Development' },
  { name: 'Figma', desc: 'Embed designs and preview files directly on an item.', icon: '🎨', color: '#F24E1E', cat: 'Design' },
  { name: 'Gmail', desc: 'Send email from any item and track replies.', icon: '✉️', color: '#EA4335', cat: 'Productivity' },
  { name: 'Google Calendar', desc: 'Schedule work and see deadlines on your calendar.', icon: '📅', color: '#4285F4', cat: 'Productivity' },
  { name: 'Zapier', desc: 'Connect Abella to thousands of apps with no code.', icon: '⚡', color: '#FF4A00', cat: 'Automation' },
  { name: 'Twilio', desc: 'Send SMS and WhatsApp alerts for critical items.', icon: '📱', color: '#F22F46', cat: 'Automation' },
  { name: 'Asana', desc: 'Migrate projects and keep historical work in sync.', icon: '🎯', color: '#F06A6A', cat: 'Productivity' },
  { name: 'Trello', desc: 'Import boards, lists and cards in one click.', icon: '📋', color: '#0079BF', cat: 'Productivity' },
  { name: 'Shopify', desc: 'Track orders and fulfilment on a single board.', icon: '🛍️', color: '#95BF47', cat: 'Operations' },
  { name: 'Intercom', desc: 'Turn conversations into support tasks automatically.', icon: '🗨️', color: '#1F8DED', cat: 'CRM' },
];

const CATEGORIES = ['All', 'Communication', 'Productivity', 'Development', 'CRM', 'Design', 'Automation', 'Operations'];

export default function Integrations() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [connected, setConnected] = useState<string[]>(['Slack']);

  const filtered = APPS.filter(
    (a) =>
      (cat === 'All' || a.cat === cat) &&
      (a.name.toLowerCase().includes(q.toLowerCase()) || a.desc.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <div className="mx-auto max-w-[1300px] p-5 lg:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">Integrations</h1>
          <p className="mt-1 text-[14px] text-ink-500">
            Connect the tools your team already uses. Abella keeps everything in sync.
          </p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search apps" className="w-[250px] pl-9" />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-[12.5px] font-bold transition-colors',
              cat === c ? 'bg-ink-900 text-white' : 'bg-white text-ink-600 border border-ink-200 hover:bg-ink-50'
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((a) => {
          const on = connected.includes(a.name);
          return (
            <div
              key={a.name}
              className="flex flex-col rounded-2xl border border-ink-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-[20px] text-white"
                  style={{ background: a.color }}
                >
                  {a.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-bold text-ink-900">{a.name}</p>
                  <Tag color="#6161FF">{a.cat}</Tag>
                </div>
              </div>
              <p className="mt-3 flex-1 text-[13px] leading-relaxed text-ink-500">{a.desc}</p>
              <Button
                size="sm"
                variant={on ? 'secondary' : 'primary'}
                className="mt-4 w-full"
                onClick={() =>
                  setConnected((c) => (on ? c.filter((x) => x !== a.name) : [...c, a.name]))
                }
              >
                {on ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-leaf" />
                    Connected
                  </>
                ) : (
                  <>
                    <Plug className="h-3.5 w-3.5" />
                    Connect
                  </>
                )}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
