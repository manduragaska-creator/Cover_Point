import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight, Play, Check, Sparkles, Zap } from 'lucide-react';
import { Button } from '../ui';
import { MockBoard } from './MockBoard';
import { cn } from '../../lib/utils';

const DEPARTMENTS = ['Marketing', 'Operations', 'IT', 'Product', 'Sales', 'HR', 'PMO'];

const AGENT_CARDS = [
  {
    icon: '🕵️',
    name: 'Vendor Researcher',
    stat: '27 vendors added',
    color: '#00C875',
    className: 'left-[2%] top-[16%]',
    delay: 0,
  },
  {
    icon: '🛡️',
    name: 'Contract Reviewer',
    stat: '5 issues found & fixed',
    color: '#FF642E',
    className: 'right-[3%] top-[8%]',
    delay: 900,
  },
  {
    icon: '🧭',
    name: 'Roadmap Builder',
    stat: 'Q1 roadmap updated',
    color: '#9B51E0',
    className: 'right-[0%] bottom-[14%]',
    delay: 1800,
  },
  {
    icon: '🚨',
    name: 'Incident Responder',
    stat: '45 incidents resolved',
    color: '#579BFC',
    className: 'left-[5%] bottom-[10%]',
    delay: 2600,
  },
];

export function Hero() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <section className="relative overflow-hidden bg-[#08080F] pt-16 lg:pt-24">
      {/* ambient gradient blobs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-32 h-[520px] w-[520px] rounded-full bg-brand-600/25 blur-[130px]" />
        <div className="absolute -right-32 top-10 h-[460px] w-[460px] rounded-full bg-grape/25 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[360px] w-[560px] rounded-full bg-lagoon/15 blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.22] dot-grid" />
      </div>

      <div className="relative mx-auto max-w-[1200px] px-5 text-center lg:px-8">
        <div
          className={cn(
            'inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.06] px-3.5 py-1.5 text-[12px] font-semibold text-white/80 backdrop-blur transition-all duration-700',
            visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
          )}
        >
          <Sparkles className="h-3.5 w-3.5 text-sun" />
          AI platform · one platform for any use case
        </div>

        <h1
          className={cn(
            'mx-auto mt-7 max-w-[980px] text-[42px] font-extrabold leading-[1.02] tracking-[-0.035em] text-white transition-all duration-700 sm:text-[60px] lg:text-[76px]',
            visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
          style={{ transitionDelay: '80ms' }}
        >
          The AI workspace for{' '}
          <span className="relative inline-block">
            <span className="bg-gradient-to-r from-sun via-coral to-grape bg-clip-text text-transparent">people and agents</span>
            <svg
              viewBox="0 0 300 14"
              className="absolute -bottom-2 left-0 h-3 w-full text-coral/70"
              preserveAspectRatio="none"
            >
              <path
                d="M2 9c60-6 120-7 296-3"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </span>
        </h1>

        <p
          className={cn(
            'mx-auto mt-7 max-w-[640px] text-[17px] leading-relaxed text-white/65 transition-all duration-700',
            visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
          style={{ transitionDelay: '160ms' }}
        >
          Get complex work done in minutes, build any tool, and automate the busywork.
          This is the new way to drive business results.
        </p>

        <div
          className={cn(
            'mt-9 flex flex-col items-center justify-center gap-3 transition-all duration-700 sm:flex-row',
            visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
          style={{ transitionDelay: '240ms' }}
        >
          <Link to="/signup">
            <Button size="lg" className="w-full px-7 text-[15px] sm:w-auto">
              Get started
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <button
            onClick={() => {
              document.getElementById('showcase')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/15 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15">
              <Play className="h-3 w-3 fill-white text-white" />
            </span>
            Watch the demo
          </button>
        </div>

        <div
          className={cn(
            'mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-white/45 transition-all duration-700',
            visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          )}
          style={{ transitionDelay: '320ms' }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-leaf" /> No credit card needed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-leaf" /> Free forever plan
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-leaf" /> Set up in 2 minutes
          </span>
        </div>

        {/* Product shot */}
        <div
          className={cn(
            'relative mx-auto mt-16 max-w-[1080px] transition-all duration-1000',
            visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
          )}
          style={{ transitionDelay: '420ms' }}
        >
          <div className="absolute inset-x-8 -bottom-6 h-32 rounded-[40px] bg-brand-500/25 blur-[70px]" />
          <div className="relative overflow-hidden rounded-[26px] border border-white/10 bg-white/[0.03] p-2.5 shadow-[0_40px_120px_-20px_rgba(97,97,255,.45)] backdrop-blur-sm">
            <div className="flex items-center gap-2 px-2 pb-2.5 pt-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-3 rounded-md bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-white/40">
                abella.app/acme-studio/website-redesign
              </span>
            </div>
            <MockBoard
              title="Website Redesign"
              subtitle="12 items · 4 groups"
              accent="#6161FF"
              groupLabel="Design"
              columns={[
                { title: 'Status', width: '19%' },
                { title: 'Owner', width: '15%' },
                { title: 'Due date', width: '16%' },
                { title: 'Priority', width: '14%' },
              ]}
              rows={[
                {
                  name: 'Create the new design system',
                  cells: [
                    { type: 'pill', color: '#FDAB3D', text: 'Working on it' },
                    { type: 'avatar', value: '2' },
                    { type: 'text', text: 'Mar 14' },
                    { type: 'pill', color: '#E2445C', text: 'Critical' },
                  ],
                },
                {
                  name: 'Design the pricing page',
                  cells: [
                    { type: 'pill', color: '#FDAB3D', text: 'Working on it' },
                    { type: 'avatar', value: '1' },
                    { type: 'text', text: 'Mar 18' },
                    { type: 'pill', color: '#FF642E', text: 'High' },
                  ],
                },
                {
                  name: 'Set up the component library',
                  cells: [
                    { type: 'pill', color: '#C4C4C4', text: 'Not started' },
                    { type: 'avatar', value: '3' },
                    { type: 'text', text: 'Mar 26' },
                    { type: 'pill', color: '#FDAB3D', text: 'Medium' },
                  ],
                },
                {
                  name: 'Release the brand guidelines',
                  cells: [
                    { type: 'pill', color: '#00C875', text: 'Done' },
                    { type: 'avatar', value: '1' },
                    { type: 'text', text: 'Feb 28' },
                    { type: 'pill', color: '#C4C4C4', text: 'Low' },
                  ],
                },
              ]}
            />
          </div>

          {/* floating agent cards */}
          {AGENT_CARDS.map((c) => (
            <div
              key={c.name}
              className={cn(
                'absolute hidden items-center gap-2.5 rounded-xl border border-white/12 bg-[#14141D]/95 px-3 py-2.5 shadow-2xl backdrop-blur lg:flex',
                c.className
              )}
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[15px]"
                style={{ background: `${c.color}22` }}
              >
                {c.icon}
              </span>
              <span>
                <span className="block text-[12px] font-bold text-white">{c.name}</span>
                <span className="block text-[10.5px] text-white/45">{c.stat}</span>
              </span>
              <span className="ml-1 h-2 w-2 animate-pulse rounded-full" style={{ background: c.color }} />
            </div>
          ))}
        </div>
      </div>

      {/* department chips */}
      <div className="relative mx-auto mt-16 max-w-[1200px] px-5 pb-24 lg:px-8">
        <div className="flex flex-wrap items-center justify-center gap-2">
          {DEPARTMENTS.map((d, i) => (
            <span
              key={d}
              className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] font-semibold text-white/70"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              {d}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function TrustedBy() {
  const logos = [
    { name: 'Canva', color: '#8B5CF6' },
    { name: 'Coca-Cola', color: '#EF4444' },
    { name: 'Vistra', color: '#0EA5E9' },
    { name: 'Universal', color: '#64748B' },
    { name: 'Holt Cat', color: '#F59E0B' },
    { name: 'Lionsgate', color: '#10B981' },
    { name: 'Carrefour', color: '#3B82F6' },
  ];
  return (
    <section className="border-b border-ink-100 bg-white py-12">
      <div className="mx-auto max-w-[1200px] px-5 lg:px-8">
        <p className="text-center text-[13px] font-semibold uppercase tracking-[0.14em] text-ink-400">
          Trusted by over 60% of the Fortune 500
        </p>
        <div className="mt-8 grid grid-cols-2 items-center gap-x-8 gap-y-6 sm:grid-cols-4 lg:grid-cols-7">
          {logos.map((l) => (
            <div
              key={l.name}
              className="flex items-center justify-center gap-2 text-ink-400 transition-colors hover:text-ink-700"
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded-md text-[11px] font-black text-white"
                style={{ background: l.color }}
              >
                {l.name[0]}
              </span>
              <span className="text-[15px] font-bold tracking-tight">{l.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
