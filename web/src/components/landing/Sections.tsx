import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Minus, Sparkles, Zap, BarChart3, Layers, Lock, Globe } from 'lucide-react';
import { Button } from '../ui';
import { MockBoard } from './MockBoard';
import { cn } from '../../lib/utils';

/* ------------------------------ use cases --------------------------------- */

const USE_CASES = [
  {
    icon: '🧭',
    title: 'PMO & Operations',
    desc: 'Track every initiative, flag blockers early and keep stakeholders in the loop.',
    color: '#6161FF',
    points: ['Portfolio visibility', 'Risk & dependency tracking'],
  },
  {
    icon: '📣',
    title: 'Marketing',
    desc: 'Plan campaigns, brief creators and ship content on every channel.',
    color: '#FF642E',
    points: ['Content calendars', 'Campaign ROI'],
  },
  {
    icon: '🎧',
    title: 'IT & Support',
    desc: 'Triage tickets, prioritise incidents and automate the boring parts.',
    color: '#00C875',
    points: ['Ticket triage', 'SLA monitoring'],
  },
  {
    icon: '🚀',
    title: 'Product',
    desc: 'Turn feedback into a roadmap the whole company can believe in.',
    color: '#9B51E0',
    points: ['Sprint planning', 'Feedback loops'],
  },
  {
    icon: '💰',
    title: 'Sales',
    desc: 'Keep your pipeline clean and make sure no deal quietly goes cold.',
    color: '#037DA4',
    points: ['Deal scoring', 'Follow-up automation'],
  },
  {
    icon: '🧑‍💼',
    title: 'HR',
    desc: 'Run a hiring pipeline that never leaves candidates hanging.',
    color: '#E2445C',
    points: ['Applicant tracking', 'Interview scheduling'],
  },
];

export function UseCases() {
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-600">
            One platform, any use case
          </span>
          <h2 className="mt-5 text-[34px] leading-[1.1] sm:text-[44px]">
            People and agents working as{' '}
            <span className="text-gradient">one team</span>
          </h2>
          <p className="mt-5 text-[17px] leading-relaxed text-ink-500">
            Every team runs on its own rhythm. Abella adapts to how you work and how your agents work with you.
          </p>
        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((u) => (
            <div
              key={u.title}
              className="group relative overflow-hidden rounded-2xl border border-ink-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-transparent hover:shadow-card"
            >
              <div
                className="absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-40"
                style={{ background: u.color }}
              />
              <span
                className="relative flex h-12 w-12 items-center justify-center rounded-xl text-[22px]"
                style={{ background: `${u.color}18` }}
              >
                {u.icon}
              </span>
              <h3 className="relative mt-4 text-[17px] font-extrabold">{u.title}</h3>
              <p className="relative mt-2 text-[14px] leading-relaxed text-ink-500">{u.desc}</p>
              <ul className="relative mt-4 space-y-1.5">
                {u.points.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-[13px] font-medium text-ink-600">
                    <Check className="h-3.5 w-3.5 text-leaf" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- showcase --------------------------------- */

const SHOWCASE = [
  {
    id: 'marketing',
    label: 'Marketing',
    icon: '📣',
    color: '#FF642E',
    headline: 'Posts, campaigns and ads. Done.',
    body: 'Campaign boards keep briefs, copy, assets and results in one place, so nothing ships late and nothing gets forgotten.',
    board: {
      title: 'Q1 Campaigns',
      accent: '#FF642E',
      groupLabel: 'In production',
      columns: [
        { title: 'Status', width: '20%' },
        { title: 'Channel', width: '18%' },
        { title: 'Launch', width: '16%' },
        { title: 'Budget', width: '14%' },
      ],
      rows: [
        {
          name: 'Spring launch: hero film',
          cells: [
            { type: 'pill', color: '#FDAB3D', text: 'Working on it' },
            { type: 'pill', color: '#579BFC', text: 'Paid social' },
            { type: 'text', text: 'Apr 02' },
            { type: 'text', text: '$48,000' },
          ],
        },
        {
          name: 'Product launch email series',
          cells: [
            { type: 'pill', color: '#00C875', text: 'Done' },
            { type: 'pill', color: '#00C875', text: 'Email' },
            { type: 'text', text: 'Mar 28' },
            { type: 'text', text: '$6,400' },
          ],
        },
        {
          name: 'Influencer shortlist',
          cells: [
            { type: 'pill', color: '#C4C4C4', text: 'Not started' },
            { type: 'pill', color: '#A25DDC', text: 'Social' },
            { type: 'text', text: 'Apr 09' },
            { type: 'text', text: '$22,500' },
          ],
        },
      ],
    },
  },
  {
    id: 'it',
    label: 'IT & Support',
    icon: '🎧',
    color: '#00C875',
    headline: 'Tickets, issues and risks. Resolved.',
    body: 'A ticket queue that routes itself. Severity, SLA and ownership are always visible, so nothing slips through the cracks.',
    board: {
      title: 'IT Support',
      accent: '#00C875',
      groupLabel: 'In progress',
      columns: [
        { title: 'Severity', width: '20%' },
        { title: 'Owner', width: '16%' },
        { title: 'Due', width: '16%' },
        { title: 'SLA', width: '18%' },
      ],
      rows: [
        {
          name: 'VPN drops for remote staff',
          cells: [
            { type: 'pill', color: '#E2445C', text: 'Critical' },
            { type: 'avatar', value: '2' },
            { type: 'text', text: 'Today' },
            { type: 'bars', value: '3' },
          ],
        },
        {
          name: 'Laptop imaging for new hires',
          cells: [
            { type: 'pill', color: '#FDAB3D', text: 'Medium' },
            { type: 'avatar', value: '1' },
            { type: 'text', text: 'Mar 21' },
            { type: 'bars', value: '2' },
          ],
        },
        {
          name: 'SSO audit log export',
          cells: [
            { type: 'pill', color: '#C4C4C4', text: 'Low' },
            { type: 'avatar', value: '1' },
            { type: 'text', text: 'Mar 30' },
            { type: 'bars', value: '1' },
          ],
        },
      ],
    },
  },
  {
    id: 'product',
    label: 'Product',
    icon: '🚀',
    color: '#9B51E0',
    headline: 'Products and new features. Deployed.',
    body: 'Feedback becomes a roadmap. Every request is linked to the customer who asked, so prioritisation is never a guessing game.',
    board: {
      title: 'Product Roadmap',
      accent: '#9B51E0',
      groupLabel: 'This quarter',
      columns: [
        { title: 'Status', width: '20%' },
        { title: 'Owner', width: '16%' },
        { title: 'Release', width: '16%' },
        { title: 'Impact', width: '18%' },
      ],
      rows: [
        {
          name: 'Offline mode for boards',
          cells: [
            { type: 'pill', color: '#FDAB3D', text: 'Working on it' },
            { type: 'avatar', value: '2' },
            { type: 'text', text: 'Apr 14' },
            { type: 'bars', value: '4' },
          ],
        },
        {
          name: 'Formula columns 2.0',
          cells: [
            { type: 'pill', color: '#00C875', text: 'Done' },
            { type: 'avatar', value: '3' },
            { type: 'text', text: 'Mar 12' },
            { type: 'bars', value: '3' },
          ],
        },
        {
          name: 'Guest permissions redesign',
          cells: [
            { type: 'pill', color: '#C4C4C4', text: 'Not started' },
            { type: 'avatar', value: '1' },
            { type: 'text', text: 'May 02' },
            { type: 'bars', value: '2' },
          ],
        },
      ],
    },
  },
  {
    id: 'sales',
    label: 'Sales',
    icon: '💰',
    color: '#579BFC',
    headline: 'Leads, follow-ups and deals. Closed.',
    body: 'Score every opportunity automatically, chase the quiet deals and know exactly which number to quote.',
    board: {
      title: 'Sales Pipeline',
      accent: '#579BFC',
      groupLabel: 'Proposal',
      columns: [
        { title: 'Stage', width: '20%' },
        { title: 'Value', width: '16%' },
        { title: 'Owner', width: '16%' },
        { title: 'Close', width: '18%' },
      ],
      rows: [
        {
          name: 'Halcyon Media',
          cells: [
            { type: 'pill', color: '#FDAB3D', text: 'Proposal' },
            { type: 'text', text: '$126,000' },
            { type: 'avatar', value: '1' },
            { type: 'text', text: 'Apr 08' },
          ],
        },
        {
          name: 'Vertex Health',
          cells: [
            { type: 'pill', color: '#6161FF', text: 'Meeting' },
            { type: 'text', text: '$58,000' },
            { type: 'avatar', value: '2' },
            { type: 'text', text: 'Apr 19' },
          ],
        },
        {
          name: 'Northwind Logistics',
          cells: [
            { type: 'pill', color: '#037DA4', text: 'New lead' },
            { type: 'text', text: '$24,000' },
            { type: 'avatar', value: '1' },
            { type: 'text', text: 'May 03' },
          ],
        },
      ],
    },
  },
  {
    id: 'hr',
    label: 'HR',
    icon: '🧑‍💼',
    color: '#FFCB00',
    headline: 'Roles, candidates and hires. Secured.',
    body: 'Every applicant gets a fast, human answer. Scorecards, interviews and offers move forward without a single spreadsheet.',
    board: {
      title: 'Hiring: Product Designer',
      accent: '#FFCB00',
      groupLabel: 'Interview',
      columns: [
        { title: 'Stage', width: '20%' },
        { title: 'Score', width: '16%' },
        { title: 'Recruiter', width: '16%' },
        { title: 'Interview', width: '18%' },
      ],
      rows: [
        {
          name: 'Priya N., Staff Designer',
          cells: [
            { type: 'pill', color: '#FDAB3D', text: 'Interview' },
            { type: 'bars', value: '4' },
            { type: 'avatar', value: '1' },
            { type: 'text', text: 'Mar 22' },
          ],
        },
        {
          name: 'Marco L., Product Designer',
          cells: [
            { type: 'pill', color: '#00C875', text: 'Offer' },
            { type: 'bars', value: '5' },
            { type: 'avatar', value: '2' },
            { type: 'text', text: 'Mar 19' },
          ],
        },
        {
          name: 'Ayana K., UX Researcher',
          cells: [
            { type: 'pill', color: '#6161FF', text: 'Screening' },
            { type: 'bars', value: '3' },
            { type: 'avatar', value: '1' },
            { type: 'text', text: 'Mar 26' },
          ],
        },
      ],
    },
  },
];

export function Showcase() {
  const [active, setActive] = useState(SHOWCASE[0].id);
  const current = SHOWCASE.find((s) => s.id === active)!;

  return (
    <section id="showcase" className="scroll-mt-20 overflow-hidden bg-ink-50 py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-white px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-600 shadow-sm">
            See it in action
          </span>
          <h2 className="mt-5 text-[34px] leading-[1.1] sm:text-[44px]">
            Get more done with <span className="text-gradient">agents and people</span>
          </h2>
          <p className="mt-5 text-[17px] leading-relaxed text-ink-500">
            Switch a tab and watch the same platform morph into the workflow your team actually runs.
          </p>
        </div>

        <div className="mt-12 flex flex-wrap justify-center gap-2">
          {SHOWCASE.map((s) => (
            <button
              key={s.id}
              onClick={() => setActive(s.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[14px] font-bold transition-all',
                active === s.id
                  ? 'bg-ink-900 text-white shadow-lg shadow-ink-900/15'
                  : 'bg-white text-ink-600 hover:bg-ink-100'
              )}
            >
              <span className="text-[16px]">{s.icon}</span>
              {s.label}
            </button>
          ))}
        </div>

        <div className="mt-12 grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div key={current.id} className="animate-slide-up">
            <h3 className="text-[26px] leading-tight sm:text-[30px]">{current.headline}</h3>
            <p className="mt-4 text-[16px] leading-relaxed text-ink-500">{current.body}</p>
            <ul className="mt-6 space-y-2.5">
              {['Built-in templates for day one', 'Automations that actually trigger', 'Views your team will adopt'].map(
                (f) => (
                  <li key={f} className="flex items-center gap-2.5 text-[14px] font-medium text-ink-700">
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black text-white"
                      style={{ background: current.color }}
                    >
                      ✓
                    </span>
                    {f}
                  </li>
                )
              )}
            </ul>
            <Link to="/signup" className="mt-8 inline-block">
              <Button>
                Start free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div key={`${current.id}-board`} className="animate-slide-up">
            <MockBoard {...current.board} className="shadow-card" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- features -------------------------------- */

const FEATURES = [
  {
    icon: Zap,
    title: 'Automations that run themselves',
    desc: 'When a status flips, move the card, ping the channel, update the CRM. No code, no glue, no babysitting.',
    color: '#FFCB00',
  },
  {
    icon: BarChart3,
    title: 'Dashboards & reporting',
    desc: 'Live charts built from your boards. See progress, load and risk without exporting a single CSV.',
    color: '#6161FF',
  },
  {
    icon: Layers,
    title: 'Views for every workflow',
    desc: 'Table, Kanban, gallery, calendar, timeline. Same data, five ways to look at it.',
    color: '#00C875',
  },
  {
    icon: Sparkles,
    title: 'Agents as teammates',
    desc: 'Assign real work to an agent. It researches, drafts, updates and reports back, with a full audit trail.',
    color: '#9B51E0',
  },
  {
    icon: Globe,
    title: '200+ integrations',
    desc: 'Slack, Google Drive, GitHub, Salesforce, HubSpot and a growing list. Everything stays in sync.',
    color: '#FF642E',
  },
  {
    icon: Lock,
    title: 'Enterprise-grade security',
    desc: 'SSO, SCIM, granular permissions and audit logs. SOC 2 Type II and ISO 27001 certified.',
    color: '#037DA4',
  },
];

export function Features() {
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-600">
            Platform capabilities
          </span>
          <h2 className="mt-5 text-[34px] leading-[1.1] sm:text-[44px]">
            Everything you need to <span className="text-gradient">run the work</span>
          </h2>
        </div>

        <div className="mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-ink-200 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-card"
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                style={{ background: f.color }}
              >
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-[16px] font-extrabold">{f.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ testimonials ------------------------------ */

const TESTIMONIALS = [
  {
    quote:
      'We replaced four different tools with Abella in a week. The board became the single source of truth for the entire company.',
    name: 'Sophie Laurent',
    role: 'Director of Operations, Northwind',
    initials: 'SL',
    color: '#6161FF',
  },
  {
    quote:
      'The automations alone paid for it. We got roughly twelve hours of manual work back every single week.',
    name: 'Marcus Cole',
    role: 'Head of Growth, Vistra',
    initials: 'MC',
    color: '#00C875',
  },
  {
    quote:
      'Our PMO lives in Abella now. Every initiative, owner, risk and dependency, visible to leadership in one click.',
    name: 'Priya Raghavan',
    role: 'VP Program Management, Universal',
    initials: 'PR',
    color: '#FF642E',
  },
];

export function Testimonials() {
  return (
    <section className="bg-[#08080F] py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
        <h2 className="mx-auto max-w-2xl text-center text-[34px] leading-[1.1] text-white sm:text-[44px]">
          Loved by teams that ship
        </h2>
        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure
              key={t.name}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors hover:bg-white/[0.07]"
            >
              <div className="flex gap-1 text-sun">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className="text-[13px]">
                    ★
                  </span>
                ))}
              </div>
              <blockquote className="mt-4 text-[15px] leading-relaxed text-white/80">“{t.quote}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[13px] font-black text-white"
                  style={{ background: t.color }}
                >
                  {t.initials}
                </span>
                <span>
                  <span className="block text-[13.5px] font-bold text-white">{t.name}</span>
                  <span className="block text-[12px] text-white/45">{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- pricing --------------------------------- */

const PLANS = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    desc: 'For individuals and small teams getting started.',
    features: ['Up to 2 boards', '3 collaborators', '5 automations', 'Unlimited time'],
    cta: 'Start for free',
    highlight: false,
  },
  {
    name: 'Standard',
    price: '$12',
    period: 'per user / month',
    desc: 'For growing teams that need the full picture.',
    features: [
      'Unlimited boards',
      'Unlimited collaborators',
      'Unlimited automations',
      'Timeline & workload views',
      'Forms and integrations',
    ],
    cta: 'Start 14-day trial',
    highlight: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: 'talk to sales',
    desc: 'For organisations that need control, scale and support.',
    features: [
      'SSO / SAML & SCIM',
      'Granular permissions',
      'Audit logs & data residency',
      'Dedicated success manager',
    ],
    cta: 'Contact sales',
    highlight: false,
  },
];

export function Pricing() {
  return (
    <section className="bg-white py-24">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-brand-600">
            Pricing
          </span>
          <h2 className="mt-5 text-[34px] leading-[1.1] sm:text-[44px]">
            Simple pricing that <span className="text-gradient">scales with you</span>
          </h2>
          <p className="mt-5 text-[17px] text-ink-500">No credit card needed. No seat minimums. Cancel anytime.</p>
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {PLANS.map((p) => (
            <div
              key={p.name}
              className={cn(
                'relative flex flex-col rounded-2xl border p-7',
                p.highlight
                  ? 'border-brand-500 bg-ink-900 text-white shadow-[0_24px_60px_-20px_rgba(97,97,255,.6)]'
                  : 'border-ink-200 bg-white'
              )}
            >
              {p.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                  Most popular
                </span>
              )}
              <h3 className={cn('text-[15px] font-extrabold uppercase tracking-wider', p.highlight ? 'text-white/70' : 'text-ink-500')}>
                {p.name}
              </h3>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-[44px] font-extrabold leading-none">{p.price}</span>
                <span className={cn('text-[13px]', p.highlight ? 'text-white/50' : 'text-ink-500')}>{p.period}</span>
              </div>
              <p className={cn('mt-3 text-[14px]', p.highlight ? 'text-white/60' : 'text-ink-500')}>{p.desc}</p>
              <ul className="mt-6 flex-1 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className={cn('flex items-start gap-2.5 text-[14px]', p.highlight ? 'text-white/85' : 'text-ink-700')}>
                    {p.highlight ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
                    ) : (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
                    )}
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/signup" className="mt-7">
                <Button variant={p.highlight ? 'primary' : 'secondary'} className="w-full">
                  {p.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------- CTA ---------------------------------- */

export function FinalCTA() {
  return (
    <section className="relative overflow-hidden bg-brand-500 py-24">
      <div className="pointer-events-none absolute inset-0 opacity-25 dot-grid" />
      <div className="pointer-events-none absolute -left-20 top-0 h-80 w-80 rounded-full bg-white/20 blur-[90px]" />
      <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-grape/40 blur-[100px]" />
      <div className="relative mx-auto max-w-3xl px-5 text-center">
        <h2 className="text-[36px] leading-[1.05] text-white sm:text-[52px]">
          Start building your workspace today
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-[17px] leading-relaxed text-white/80">
          Join thousands of teams who replaced scattered spreadsheets and status meetings with one beautiful source of truth.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/signup">
            <Button size="lg" className="bg-white text-brand-600 hover:bg-white/90">
              Get started free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="ghost" className="border border-white/30 text-white hover:bg-white/10">
              I already have an account
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
