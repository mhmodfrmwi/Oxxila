// The settings page look: what a group is about on one side, its rows on the other. A row is a question and a short answer.
import { useId, type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { AdminSwitch } from '../ui/AdminSwitch'
import { GlassCard } from '../ui/GlassCard'

export function SettingsSection({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="grid gap-3 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="lg:pt-4">
        <h2 id={id} className="text-base font-bold text-primary-text">{title}</h2>
        <p className="mt-1 max-w-prose text-sm leading-6 text-primary-text/70">{subtitle}</p>
      </div>
      <GlassCard strong padding="none" className="min-w-0 px-4 sm:px-5">
        <div className="divide-y divide-primary-text/[0.07]">{children}</div>
        {footer && <div className="flex flex-col gap-4 border-t border-primary-text/[0.07] py-4 empty:hidden">{footer}</div>}
      </GlassCard>
    </section>
  )
}

interface NumberRowProps {
  label: string
  help: string
  unit: string
  value: string
  min: number
  max: number
  step?: string
  /** Shown while the box is empty: an empty box turns the rule off. */
  placeholder?: string
  /** What is wrong with the value; the row says it instead of the help. */
  error?: string
  disabled?: boolean
  onChange: (value: string) => void
}

export function NumberRow({ label, help, unit, value, min, max, step, placeholder, error, disabled, onChange }: NumberRowProps) {
  const id = useId()
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-primary-text">{label}</label>
        <p id={`${id}-help`} className={cn('mt-0.5 max-w-prose text-xs leading-5', error ? 'font-medium text-support-error' : 'text-primary-text/70')}>{error ?? help}</p>
      </div>
      <span
        className={cn(
          'flex h-10 w-32 shrink-0 items-center overflow-hidden rounded-xl border bg-primary-text/[0.04] transition-colors focus-within:ring-2',
          error ? 'border-support-error/60 focus-within:ring-support-error/25' : 'border-primary-text/10 hover:border-primary-text/20 focus-within:border-accent/60 focus-within:ring-accent/25',
          disabled && 'opacity-60',
        )}
      >
        <input
          id={id} type="number" dir="ltr" min={min} max={max} step={step} disabled={disabled} value={value} placeholder={placeholder}
          aria-describedby={`${id}-help`} aria-invalid={Boolean(error) || undefined}
          onChange={(e) => onChange(e.target.value)}
          className="h-full min-w-0 flex-1 bg-transparent px-2 text-center text-sm font-semibold tabular-nums text-primary-text outline-none [appearance:textfield] placeholder:font-normal placeholder:text-primary-text/70 disabled:cursor-not-allowed [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <span className="flex h-full min-w-11 items-center justify-center border-s border-primary-text/10 px-2 text-xs text-primary-text/70">{unit}</span>
      </span>
    </div>
  )
}

export const SwitchRow = ({ label, help, checked, disabled, onChange }: { label: string; help: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) => (
  <div className="py-4">
    <AdminSwitch checked={checked} disabled={disabled} onChange={onChange} label={label} description={help} className="flex-row-reverse justify-between gap-4" />
  </div>
)

/** A row whose answer is not a number: a choice between two. */
export const ChoiceRow = ({ label, help, children }: { label: string; help: string; children: ReactNode }) => (
  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-4">
    <div className="min-w-0">
      <p className="text-sm font-medium text-primary-text">{label}</p>
      <p className="mt-0.5 text-xs leading-5 text-primary-text/70">{help}</p>
    </div>
    {children}
  </div>
)
