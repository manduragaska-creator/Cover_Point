import { cn } from '../../lib/utils';

interface MockRow {
  name: string;
  cells: { type: string; color?: string; text?: string; value?: string }[];
}

interface MockColumn {
  title: string;
  width?: string;
}

export function MockBoard({
  title,
  subtitle,
  accent = '#6161FF',
  columns,
  rows,
  className,
  groupLabel,
}: {
  title: string;
  subtitle?: string;
  accent?: string;
  columns: MockColumn[];
  rows: MockRow[];
  className?: string;
  groupLabel?: string;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-white/10 bg-[#16161F] shadow-2xl',
        className
      )}
    >
      <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3">
        <span className="flex h-6 w-6 items-center justify-center rounded-md text-[12px]" style={{ background: `${accent}22` }}>
          {accent === '#6161FF' ? '🎯' : accent === '#00C875' ? '💰' : accent === '#FF642E' ? '📣' : '🗂️'}
        </span>
        <span className="text-[13px] font-bold text-white">{title}</span>
        {subtitle && <span className="ml-auto text-[11px] text-white/40">{subtitle}</span>}
      </div>

      <div className="flex min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex border-b border-white/10 bg-white/[0.02]">
            <div className="w-[42%] shrink-0 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-white/35">
              Item
            </div>
            {columns.map((c) => (
              <div
                key={c.title}
                className="shrink-0 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-white/35"
                style={{ width: c.width || '19%' }}
              >
                {c.title}
              </div>
            ))}
          </div>

          {groupLabel && (
            <div className="flex items-center gap-2 bg-white/[0.03] px-4 py-2">
              <span className="h-3 w-3 rounded-sm" style={{ background: accent }} />
              <span className="text-[11px] font-bold text-white/70">{groupLabel}</span>
              <span className="text-[10px] text-white/30">4 items</span>
            </div>
          )}

          {rows.map((row, i) => (
            <div
              key={row.name}
              className="flex items-center border-b border-white/[0.06] transition-colors hover:bg-white/[0.04]"
              style={{ opacity: 1 - i * 0.06 }}
            >
              <div className="w-[42%] min-w-0 shrink-0 truncate px-4 py-2.5 text-[12px] font-medium text-white/90">
                {row.name}
              </div>
              {row.cells.map((cell, j) => (
                <div key={j} className="shrink-0 px-3 py-2.5" style={{ width: columns[j]?.width || '19%' }}>
                  {cell.type === 'pill' && (
                    <span
                      className="inline-block rounded-md px-2 py-[3px] text-[10px] font-bold"
                      style={{ background: `${cell.color}26`, color: cell.color }}
                    >
                      {cell.text}
                    </span>
                  )}
                  {cell.type === 'text' && (
                    <span className="text-[11px] text-white/45">{cell.text}</span>
                  )}
                  {cell.type === 'avatar' && (
                    <div className="flex -space-x-1.5">
                      {(['#6161FF', '#00C875', '#FF642E'] as const)
                        .slice(0, (cell.value ? Number(cell.value) : 1))
                        .map((c, k) => (
                          <span
                            key={k}
                            className="inline-block h-5 w-5 rounded-full border-2 border-[#16161F]"
                            style={{ background: c }}
                          />
                        ))}
                    </div>
                  )}
                  {cell.type === 'check' && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-[5px] bg-leaf text-[10px] font-black text-[#16161F]">
                      ✓
                    </span>
                  )}
                  {cell.type === 'bars' && (
                    <div className="flex items-center gap-[3px]">
                      {[0, 1, 2, 3].map((b) => (
                        <span
                          key={b}
                          className="h-3 w-1 rounded-[1px]"
                          style={{ background: b < (Number(cell.value) || 2) ? accent : 'rgba(255,255,255,.14)' }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
