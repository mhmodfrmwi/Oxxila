// src/components/partners/ui.tsx — building blocks shared by the partner pages and the partner dashboard.
import '../../styles/partners.css'
import { Check, Eye, EyeOff, Loader2, LockKeyhole, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, type LinkProps } from 'react-router-dom'
import { Art, type ArtName } from './art'
import mark from '../../assets/oxxila-logo-mark.svg'
import { useWhatsAppSupport } from '../../hooks/useWhatsAppSupport'
import { cn } from '../../lib/cn'

/** p solid · l tinted · w white · o outline · g text only */
type Kind = 'p' | 'l' | 'w' | 'o' | 'g'
type Size = 'lg' | 'md' | 'sm'

const buttonClass = (kind: Kind, size: Size, full?: boolean, className?: string) =>
  cn('pp-b', kind, size !== 'md' && size, full && 'full', className)

interface Look {
  kind?: Kind
  size?: Size
  full?: boolean
  icon?: LucideIcon
}

export function PButton({
  kind = 'p', size = 'md', full, icon: Icon, loading, className, children, disabled, type = 'button', ...props
}: Look & { loading?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass(kind, size, full, className)} {...props}>
      {loading ? <Loader2 size={18} className="animate-spin" aria-hidden /> : Icon ? <Icon size={18} strokeWidth={1.7} aria-hidden /> : null}
      {children}
    </button>
  )
}

export function PLink({ kind = 'p', size = 'md', full, icon: Icon, className, children, ...props }: Look & LinkProps) {
  return (
    <Link className={buttonClass(kind, size, full, className)} {...props}>
      {Icon ? <Icon size={18} strokeWidth={1.7} aria-hidden /> : null}
      {children}
    </Link>
  )
}

/** The partner's code as a paper ticket: the same object on the site, in the emails and in the dashboard. Public pages give a `phrase` instead of a code. */
export function Ticket({
  code, phrase, label, size, children, className,
}: ({ code: string; phrase?: undefined } | { phrase: string; code?: undefined }) & {
  label?: string
  size?: 's' | 'l'
  children?: ReactNode
  className?: string
}) {
  const { t } = useTranslation('hub')
  return (
    <div className={cn('pp-tks', size, className)}>
      <div className="pp-tk">
        <div className="pp-tk-top">
          <div className="min-w-0">
            <div className="pp-tk-label">{label ?? t('yourCode')}</div>
            {phrase ? <div className="pp-tk-code phrase">{phrase}</div> : <div className="pp-tk-code"><bdi dir="ltr">{code}</bdi></div>}
          </div>
          <img src={mark} alt="" />
        </div>
        <div className="pp-tk-cut" />
        <div className="pp-tk-foot">{children}</div>
      </div>
    </div>
  )
}

export function Photo({ name, src, className, position, alt = '', children }: {
  name: 'serum' | 'cleanser' | 'drop' | 'foam' | 'box'
  /** A picture from the dashboard, instead of the built-in one. */
  src?: string
  className?: string
  position?: string
  alt?: string
  children?: ReactNode
}) {
  return (
    <div className={cn('pp-ph', className)}>
      <img src={src || `/images/partners/${name}.webp`} alt={alt} style={{ objectPosition: position }} />
      {children}
    </div>
  )
}

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  label: string
  error?: string
  hint?: string
  ltr?: boolean
  /** A small picture at the start of the box. */
  icon?: LucideIcon
  optional?: boolean
  wrapClassName?: string
}

export function Field({ label, error, hint, ltr, icon: Icon, optional, wrapClassName, ...props }: FieldProps) {
  const id = useId()
  return (
    <label className={cn('pp-f', wrapClassName)} htmlFor={id}>
      <FieldLabel optional={optional}>{label}</FieldLabel>
      <span className="pp-in-w">
        {Icon ? <Icon size={19} strokeWidth={1.7} aria-hidden /> : null}
        <input
          id={id}
          className="pp-in"
          dir={ltr ? 'ltr' : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-d` : undefined}
          {...props}
        />
      </span>
      <FieldNote id={`${id}-d`} error={error} hint={hint} />
    </label>
  )
}

export function FieldLabel({ children, optional }: { children: ReactNode; optional?: boolean }) {
  const { t } = useTranslation('hub')
  return <span>{children}{optional ? <span className="pp-m pp-s font-normal"> ({t('apply.optional')})</span> : null}</span>
}

export function FieldNote({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) return <span id={id} role="alert" className="pp-err">{error}</span>
  if (hint) return <span id={id} className="pp-m pp-s font-normal">{hint}</span>
  return null
}

export function PasswordField({ label, error, ...props }: Omit<FieldProps, 'icon' | 'optional' | 'hint' | 'ltr' | 'wrapClassName'>) {
  const { t } = useTranslation('hub')
  const id = useId()
  const [shown, setShown] = useState(false)
  const Icon = shown ? EyeOff : Eye
  return (
    <div className="pp-f">
      <label htmlFor={id}>{label}</label>
      <span className="pp-in-w relative">
        <LockKeyhole size={19} strokeWidth={1.7} aria-hidden />
        <input
          id={id}
          className="pp-in"
          dir="ltr"
          style={{ paddingInlineEnd: 56 }}
          type={shown ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-d` : undefined}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          aria-label={t(shown ? 'password.hide' : 'password.show')}
          className="pp-m absolute end-1 top-1 flex size-[46px] items-center justify-center"
        >
          <Icon size={21} strokeWidth={1.7} aria-hidden />
        </button>
      </span>
      <FieldNote id={`${id}-d`} error={error} />
    </div>
  )
}

/** A line with a round icon, a title and a short text. */
export function IconRow({ icon: Icon, title, text, children }: { icon: LucideIcon; title: ReactNode; text?: ReactNode; children?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-4 py-4">
      <span className="pp-ic"><Icon size={21} strokeWidth={1.7} aria-hidden /></span>
      <span className="min-w-[130px] flex-1">
        <b className="block font-semibold">{title}</b>
        {text ? <span className="pp-m">{text}</span> : null}
      </span>
      {children}
    </li>
  )
}

export function Ticked({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-start gap-2">
      <Check size={18} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 shrink-0" />
      <span>{children}</span>
    </span>
  )
}

/** Opens the store's WhatsApp; nothing when no number is set in the dashboard. */
export function WhatsAppLink({ children, className, tip }: { children: ReactNode; className?: string; /** The name the icons-only sidebar shows beside it. */ tip?: string }) {
  const url = useWhatsAppSupport()
  if (!url) return null
  return <a href={url} target="_blank" rel="noopener noreferrer" className={className} data-tip={tip}>{children}</a>
}

// ── Dashboard pieces ──

type Tone = 'v' | 'wa' | 'ok' | 'no'

/** A strip above the page: news that needs a reaction. */
export function Banner({ tone = 'v', icon: Icon, title, children, actions }: {
  tone?: Tone
  icon: LucideIcon
  title: ReactNode
  children?: ReactNode
  actions?: ReactNode
}) {
  return (
    <section role="status" className={cn('pp-bn', tone !== 'v' && tone)}>
      <Icon size={20} strokeWidth={1.7} aria-hidden className="pp-bn-i" />
      <div className="min-w-0 flex-[1_1_220px]">
        <div className="text-[15px] font-semibold">{title}</div>
        {children ? <div className="pp-s text-[var(--pp-body)]">{children}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </section>
  )
}

/** A window in the middle (a sheet from the bottom on a phone). Esc and the backdrop close it. */
export function PDialog({ title, lead, onClose, children, footer, wide }: {
  title: string
  lead?: ReactNode
  onClose: () => void
  children?: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const { t } = useTranslation('hub')
  const id = useId()
  const box = useRef<HTMLElement>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    box.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close.current()
        return
      }
      if (event.key !== 'Tab' || !box.current) return
      const items = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex="0"]')]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      before?.focus?.()
    }
  }, [])

  return (
    <div className="pp pp-scr" onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <section ref={box} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} className={cn('pp-dg', wide && 'wide')}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 id={id} className="text-[17px] leading-[1.45] font-semibold">{title}</h2>
            {lead ? <p className="pp-m">{lead}</p> : null}
          </div>
          <button type="button" className="pp-ib !size-9" aria-label={t('close')} onClick={onClose}><X size={17} strokeWidth={1.8} aria-hidden /></button>
        </div>
        <div className="mt-4">{children}</div>
        {footer ? <div className="mt-5 flex flex-wrap gap-2">{footer}</div> : null}
      </section>
    </div>
  )
}

/** The big round icon with a title and a line, for pages with nothing to show yet. */
/** Nothing here yet: one picture, one line, and the useful button. */
export function Empty({ icon: Icon, art, title, text, children }: { icon?: LucideIcon; art?: ArtName; title: string; text?: string; children?: ReactNode }) {
  return (
    <section className="pp-card flex flex-col items-center gap-1 !py-9 text-center">
      {art ? <Art name={art} size={104} className="text-[var(--pp-link)]" /> : Icon ? (
        <span className="relative flex h-[84px] w-[66px] items-center justify-center pt-5 text-[var(--pp-link)]">
          <svg viewBox="4.5 1.8 15 20.9" aria-hidden className="absolute inset-0 size-full"><path d={DROP} fill="var(--pp-soft)" /></svg>
          <Icon size={26} strokeWidth={1.6} aria-hidden className="relative" />
        </span>
      ) : null}
      <h2 className="pp-h2 mt-2.5">{title}</h2>
      {text ? <p className="pp-m max-w-[380px]">{text}</p> : null}
      {children ? <div className="mt-3.5">{children}</div> : null}
    </section>
  )
}

export function Meter({ percent, label, tall }: { percent: number; label?: string; tall?: boolean }) {
  const value = Math.max(0, Math.min(100, percent))
  return (
    <div className={cn('pp-meter', tall && 'tall')} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} aria-label={label}>
      <span style={{ width: `${value}%` }} />
    </div>
  )
}

const DROP = 'M12 1.8S4.5 10.2 4.5 15.2a7.5 7.5 0 0 0 15 0C19.5 10.2 12 1.8 12 1.8z'
/** Progress as drops, one for each order. For small goals only; use Meter for the rest. */
export function Drops({ got, of, label, size = 30 }: { got: number; of: number; label?: string; size?: number }) {
  return (
    <div className="flex" style={{ gap: Math.round(size / 5) }} role="progressbar" aria-valuemin={0} aria-valuemax={of} aria-valuenow={Math.min(got, of)} aria-label={label}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden className="h-auto min-w-0 flex-[1_1_0]" style={{ maxWidth: size }}>
          <path d={DROP} fill={i < got ? 'var(--pp-brand)' : 'var(--pp-tint2)'} />
        </svg>
      ))}
    </div>
  )
}

export function SoftIcon({ icon: Icon, on, size = 36 }: { icon: LucideIcon; on?: boolean; size?: number }) {
  return (
    <span className={cn('pp-soft', on && 'on')} style={{ width: size, height: size }}>
      <Icon size={Math.round(size / 2)} strokeWidth={1.7} aria-hidden />
    </span>
  )
}

export function Tag({ tone, children }: { tone?: 'ok' | 'wa' | 'gr' | 'no'; children: ReactNode }) {
  return <span className={cn('pp-tag', tone)}>{children}</span>
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className="pp-sw" onClick={() => onChange(!checked)}>
      <span />
    </button>
  )
}

export function Skeleton({ className }: { className?: string }) {
  const { t } = useTranslation('hub')
  return <div className={cn('pp-sk', className)} role="status" aria-label={t('loading')}><i /><i /><i /></div>
}
