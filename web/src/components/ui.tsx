import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { X, Check, ChevronDown } from 'lucide-react';
import { cn, initials, hexToRgba } from '../lib/utils';

/* ---------------------------------- logo ---------------------------------- */

const BRAND_DOTS = ['#FF3D57', '#FFCB00', '#00C875', '#579BFC', '#9B51E0'];

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2 select-none', className)}>
      <div className="relative h-6 w-6 shrink-0">
        {BRAND_DOTS.map((c, i) => (
          <span
            key={c}
            className="absolute block h-2.5 w-2.5 rounded-[3px]"
            style={{
              background: c,
              left: i % 2 === 0 ? 0 : 10,
              top: i < 2 ? 0 : 9,
            }}
          />
        ))}
      </div>
      {!compact && (
        <span className="font-display text-[20px] font-extrabold tracking-[-0.03em] text-ink-900">
          abella
        </span>
      )}
    </div>
  );
}

/* --------------------------------- button --------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';
type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 shadow-sm shadow-brand-500/25',
  secondary: 'bg-white text-ink-700 border border-ink-200 hover:bg-ink-50 hover:border-ink-300',
  ghost: 'text-ink-600 hover:bg-ink-100 hover:text-ink-900',
  danger: 'bg-coral text-white hover:brightness-95',
  dark: 'bg-ink-900 text-white hover:bg-ink-800',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2 rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-150 select-none',
        'focus-ring disabled:opacity-50 disabled:pointer-events-none active:scale-[.98]',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({
  className,
  label,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label?: string }) {
  return (
    <button
      title={label}
      aria-label={label}
      className={cn(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition-colors',
        'hover:bg-ink-100 hover:text-ink-900 focus-ring',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* --------------------------------- avatar --------------------------------- */

export function Avatar({
  name,
  color = '#6161FF',
  size = 28,
  image,
  className,
  title,
}: {
  name: string;
  color?: string;
  size?: number;
  image?: string | null;
  className?: string;
  title?: string;
}) {
  return (
    <span
      title={title || name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-white',
        className
      )}
      style={{
        width: size,
        height: size,
        background: color,
        fontSize: Math.max(9, size * 0.4),
      }}
    >
      {image ? <img src={image} alt={name} className="h-full w-full rounded-full object-cover" /> : initials(name)}
    </span>
  );
}

export function AvatarStack({
  people,
  max = 4,
  size = 24,
}: {
  people: { id: string; name: string; color: string }[];
  max?: number;
  size?: number;
}) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <div className="flex items-center -space-x-1.5">
      {shown.map((p) => (
        <Avatar key={p.id} name={p.name} color={p.color} size={size} />
      ))}
      {rest > 0 && (
        <span
          className="inline-flex items-center justify-center rounded-full bg-ink-200 font-bold text-ink-700 ring-2 ring-white"
          style={{ width: size, height: size, fontSize: size * 0.36 }}
        >
          +{rest}
        </span>
      )}
    </div>
  );
}

/* ---------------------------------- inputs -------------------------------- */

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-xl border border-ink-200 bg-white px-3 text-sm text-ink-900 placeholder:text-ink-400',
        'transition-shadow focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400',
        'transition-shadow focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10',
        className
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink-700">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink-500">{hint}</span>}
    </label>
  );
}

export function Select({
  value,
  onChange,
  options,
  className,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  placeholder?: string;
}) {
  return (
    <div className={cn('relative', className)}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full appearance-none rounded-xl border border-ink-200 bg-white pl-3 pr-9 text-sm text-ink-900 focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-500/10"
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-ring',
        checked ? 'bg-brand-500' : 'bg-ink-300'
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
        )}
      />
    </button>
  );
}

/* ---------------------------------- modal --------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  width = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div
        className={cn(
          'relative w-full animate-scale-in rounded-2xl bg-white shadow-modal',
          width
        )}
      >
        {title && (
          <div className="flex items-center justify-between border-b border-ink-200 px-5 py-4">
            <h3 className="text-base font-bold text-ink-900">{title}</h3>
            <IconButton label="Close" onClick={onClose}>
              <X className="h-4.5 w-4.5" />
            </IconButton>
          </div>
        )}
        <div className="max-h-[80vh] overflow-y-auto app-scroll p-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}

/* ---------------------------------- menu ---------------------------------- */

export function Menu({
  trigger,
  children,
  align = 'right',
  width = 'w-56',
  side = 'bottom',
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  width?: string;
  side?: 'bottom' | 'top';
}) {
  const [open, setOpen] = useState(false);
  const [flip, setFlip] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Flip upwards when there isn't enough room below the trigger.
  useLayoutEffect(() => {
    if (!open || !ref.current) return;
    const t = ref.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - t.bottom;
    setFlip(spaceBelow < 240 && t.top > spaceBelow);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const opensUp = side === 'top' || flip;

  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div
          className={cn(
            'absolute z-50 max-h-[min(60vh,420px)] animate-scale-in overflow-y-auto app-scroll rounded-xl border border-ink-200 bg-white p-1 shadow-pop',
            width,
            align === 'right' ? 'right-0' : 'left-0',
            opensUp ? 'bottom-full mb-1.5' : 'mt-1.5'
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  children,
  onClick,
  icon,
  danger,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors',
        disabled ? 'cursor-not-allowed text-ink-400' : 'text-ink-700 hover:bg-ink-100',
        danger && 'text-coral hover:bg-red-50'
      )}
    >
      {icon && <span className="shrink-0 text-ink-400">{icon}</span>}
      <span className="flex-1 truncate">{children}</span>
    </button>
  );
}

export function MenuSeparator() {
  return <div className="my-1 h-px bg-ink-200" />;
}

/* --------------------------------- toasts --------------------------------- */

interface Toast {
  id: number;
  title: string;
  description?: string;
  tone?: 'default' | 'success' | 'error';
}

const ToastContext = createContext<{ push: (t: Omit<Toast, 'id'>) => void }>(null as any);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = (t: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3800);
  };

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[200] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-ink-200 bg-white p-3.5 shadow-pop animate-slide-up"
            >
              <span
                className={cn(
                  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                  t.tone === 'success' && 'bg-leaf/15 text-leaf',
                  t.tone === 'error' && 'bg-red-100 text-coral',
                  (!t.tone || t.tone === 'default') && 'bg-brand-100 text-brand-600'
                )}
              >
                {t.tone === 'error' ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-ink-900">{t.title}</p>
                {t.description && <p className="mt-0.5 text-xs text-ink-600">{t.description}</p>}
              </div>
            </div>
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* -------------------------------- misc bits -------------------------------- */

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent',
        className
      )}
    />
  );
}

export function Tag({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-2 py-[3px] text-[11px] font-bold"
      style={{ background: hexToRgba(color, 0.16), color: color }}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-100 text-ink-400">
          {icon}
        </div>
      )}
      <h3 className="text-base font-bold text-ink-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ProgressBar({ percent, color = '#00C875' }: { percent: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-200">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${Math.max(0, Math.min(100, percent))}%`, background: color }}
      />
    </div>
  );
}
