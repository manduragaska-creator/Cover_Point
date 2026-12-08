import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '../ui';

const AGENT_TILES = [
  { emoji: '🧑‍🎨', from: '#6161FF', to: '#A25DDC' },
  { emoji: '👩‍💻', from: '#00C875', to: '#037DA4' },
  { emoji: '🧑‍🚀', from: '#FF642E', to: '#FDAB3D' },
];

function Tile({ from, to, emoji }: { from: string; to: string; emoji: string }) {
  return (
    <span
      className="mx-1 inline-flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-2xl text-[26px] shadow-[0_6px_20px_rgba(16,24,40,.18)] sm:h-[86px] sm:w-[86px] sm:text-[34px]"
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      {emoji}
    </span>
  );
}

function MarqueeRow() {
  return (
    <div className="flex shrink-0 items-center">
      <span className="whitespace-nowrap px-3 text-[54px] font-extrabold leading-none tracking-[-0.045em] text-ink-900 sm:text-[92px] lg:text-[132px]">
        Built for people
      </span>
      <span className="flex shrink-0 items-center">
        {AGENT_TILES.map((t) => (
          <Tile key={t.emoji} {...t} />
        ))}
      </span>
      <span className="whitespace-nowrap px-3 text-[54px] font-extrabold leading-none tracking-[-0.045em] text-ink-900 sm:text-[92px] lg:text-[132px]">
        and agents
      </span>
      <span className="flex shrink-0 items-center">
        {AGENT_TILES.map((t) => (
          <Tile key={`b-${t.emoji}`} {...t} />
        ))}
      </span>
    </div>
  );
}

/**
 * Full-bleed scrolling band, the "closure" strip on monday.com, where the
 * headline repeats endlessly behind the closing call to action.
 */
export function MegaMarquee() {
  return (
    <section className="relative overflow-hidden bg-white pt-20">
      <div className="pointer-events-none select-none">
        <div
          className="flex w-max animate-marquee items-center"
          style={{ animationDuration: '28s' }}
          aria-hidden="true"
        >
          <MarqueeRow />
          <MarqueeRow />
        </div>
      </div>

      <div className="relative mx-auto flex max-w-[1200px] flex-col items-center gap-3 px-5 pb-20 pt-16 text-center lg:pt-20">
        <h2 className="max-w-3xl text-[30px] font-extrabold leading-[1.08] tracking-[-0.02em] text-ink-900 sm:text-[42px]">
          Get more done with people and agents working as one team
        </h2>
        <p className="max-w-xl text-[16px] leading-relaxed text-ink-500 sm:text-[17px]">
          Start free, invite your team, and let the board do the chasing for you.
        </p>
        <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row">
          <Link to="/signup">
            <Button size="lg" className="px-7">
              Get started
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <a href="#pricing">
            <Button size="lg" variant="secondary" className="px-7">
              Talk to sales
              <ArrowRight className="h-4 w-4" />
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ logo marquee ------------------------------ */

const LOGOS = [
  { name: 'Canva', color: '#8B5CF6' },
  { name: 'Coca-Cola', color: '#EF4444' },
  { name: 'Vistra', color: '#0EA5E9' },
  { name: 'Universal', color: '#64748B' },
  { name: 'Holt Cat', color: '#F59E0B' },
  { name: 'Lionsgate', color: '#10B981' },
  { name: 'Carrefour', color: '#3B82F6' },
  { name: 'Spotify', color: '#1DB954' },
  { name: 'Airbnb', color: '#FF5A5F' },
  { name: 'Netflix', color: '#E50914' },
];

export function LogoMarquee() {
  const row = (
    <div className="flex shrink-0 items-center gap-14 pr-14">
      {LOGOS.map((l) => (
        <div key={l.name} className="flex shrink-0 items-center gap-2 text-ink-400 transition-colors hover:text-ink-700">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md text-[11px] font-black text-white"
            style={{ background: l.color }}
          >
            {l.name[0]}
          </span>
          <span className="whitespace-nowrap text-[15px] font-bold tracking-tight">{l.name}</span>
        </div>
      ))}
    </div>
  );

  return (
    <section className="border-y border-ink-100 bg-white py-10">
      <p className="mb-7 text-center text-[13px] font-semibold uppercase tracking-[0.14em] text-ink-400">
        Trusted by over 60% of the Fortune 500
      </p>
      <div className="relative overflow-hidden">
        <div
          className="flex w-max animate-marquee items-center"
          style={{ animationDuration: '38s' }}
          aria-hidden="true"
        >
          {row}
          {row}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-white to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-white to-transparent" />
      </div>
    </section>
  );
}
