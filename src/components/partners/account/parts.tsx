// Small pieces shared by the partner programme page in the store account.
import type { LucideIcon } from 'lucide-react'
import type { ReactNode, SVGProps } from 'react'
import { cn } from '../../../lib/cn'

export { FacebookIcon, InstagramIcon } from '../../landing/footer/SocialIcons'
export { WhatsAppIcon } from '../../landing/contact/WhatsAppIcon'

/** Brand glyph: Lucide has no TikTok icon. */
export function TikTokIcon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
      <path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  )
}

export type Tone = 'accent' | 'ok' | 'bad' | 'muted'
const TONE: Record<Tone, string> = {
  accent: 'bg-accent/15 text-accent',
  ok: 'bg-support-success/15 text-support-success',
  bad: 'bg-support-error/12 text-support-error',
  muted: 'bg-surface-subtle text-secondary-text',
}

/** The big round icon, the title and the line under it. */
export function StateCard({ icon: Icon, tone = 'accent', title, children, className }: {
  icon: LucideIcon
  tone?: Tone
  title: string
  children?: ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-[var(--pp-r3,20px)] border border-border-subtle bg-card px-5 py-8 text-center sm:px-10 sm:py-10', className)}>
      <span className={cn('mx-auto flex size-16 items-center justify-center rounded-full', TONE[tone])}>
        <Icon size={28} strokeWidth={1.8} aria-hidden />
      </span>
      <h2 className="mt-4 text-xl font-semibold text-primary-text">{title}</h2>
      {children}
    </section>
  )
}

export function Pill({ icon: Icon, tone, children }: { icon: LucideIcon; tone: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', TONE[tone])}>
      <Icon size={13} strokeWidth={2.2} aria-hidden />
      {children}
    </span>
  )
}

/** A soft box inside the page: the form sections, the application details. */
export function Box({ title, hint, children, className }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0 rounded-[var(--pp-r3,20px)] border border-border-subtle bg-card p-5 shadow-[0_1px_2px_rgba(30,20,80,0.04)] sm:p-6', className)}>
      <h2 className="text-base font-semibold text-primary-text">{title}</h2>
      {hint ? <p className="mt-0.5 text-[13px] text-secondary-text">{hint}</p> : null}
      <div className={hint ? 'mt-4' : 'mt-3'}>{children}</div>
    </section>
  )
}

export function Notice({ tone = 'ok', children }: { tone?: 'ok' | 'bad'; children: ReactNode }) {
  return (
    <p
      role={tone === 'bad' ? 'alert' : 'status'}
      className={cn(
        'rounded-[var(--pp-r3,20px)] px-4 py-3 text-sm font-medium',
        tone === 'ok' ? 'bg-support-success/12 text-support-success' : 'bg-support-error/10 text-support-error',
      )}
    >
      {children}
    </p>
  )
}
