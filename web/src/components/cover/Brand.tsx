import { ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { initials } from '../../lib/booking';

export function CoverLogo({
  light = false,
  compact = false,
  className,
}: {
  light?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex select-none items-center gap-2.5', className)}>
      <span
        className={cn(
          'grid place-items-center rounded-[13px] shadow-sm',
          light ? 'bg-white/12 text-white ring-1 ring-white/20' : 'bg-cover-900 text-white'
        )}
        style={{ width: compact ? 32 : 38, height: compact ? 32 : 38 }}
      >
        <ShieldCheck className={compact ? 'h-4 w-4' : 'h-[19px] w-[19px]'} strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="flex items-baseline gap-0">
          <span
            className={cn(
              'font-display text-[21px] font-extrabold tracking-[-0.04em]',
              light ? 'text-white' : 'text-cover-950'
            )}
          >
            cover
          </span>
          <span
            className={cn(
              'font-display text-[21px] font-extrabold tracking-[-0.04em]',
              light ? 'text-cover-300' : 'text-cover-600'
            )}
          >
            point
          </span>
        </span>
      )}
    </div>
  );
}

export function AdvisorAvatar({
  name,
  color,
  size = 56,
  className,
}: {
  name: string;
  color: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn('relative inline-grid shrink-0 place-items-center rounded-2xl font-extrabold text-white', className)}
      style={{
        width: size,
        height: size,
        background: `linear-gradient(145deg, ${color} 0%, ${color}CC 55%, #0A2433 140%)`,
        fontSize: Math.max(13, size * 0.31),
        boxShadow: `0 10px 24px -12px ${color}99, inset 0 1px 0 rgba(255,255,255,.28)`,
      }}
    >
      {initials(name)}
      <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-cover-600">
        <ShieldCheck className="h-2.5 w-2.5 text-white" strokeWidth={3} />
      </span>
    </span>
  );
}
