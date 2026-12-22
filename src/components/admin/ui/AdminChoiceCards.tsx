// src/components/admin/ui/AdminChoiceCards.tsx
import type { LucideIcon } from 'lucide-react'
import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

export interface AdminChoice<T extends string> {
  value: T
  title: ReactNode
  description?: ReactNode
  icon?: LucideIcon
}

interface AdminChoiceCardsProps<T extends string> {
  options: readonly AdminChoice<T>[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
  disabled?: boolean
  className?: string
}

/** Radio group drawn as cards: icon, title and a one-line explanation each. */
export function AdminChoiceCards<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
  disabled = false,
  className,
}: AdminChoiceCardsProps<T>) {
  const { i18n } = useTranslation()
  const ref = useRef<HTMLDivElement>(null)

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const rtl = i18n.dir() === 'rtl'
    const forward = ['ArrowDown', rtl ? 'ArrowLeft' : 'ArrowRight']
    const back = ['ArrowUp', rtl ? 'ArrowRight' : 'ArrowLeft']
    if (![...forward, ...back].includes(event.key)) return
    event.preventDefault()
    const index = options.findIndex((option) => option.value === value)
    const step = forward.includes(event.key) ? 1 : -1
    const next = (index + step + options.length) % options.length
    onChange(options[next].value)
    ref.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
  }

  return (
    <div ref={ref} role="radiogroup" aria-label={ariaLabel} onKeyDown={onKeyDown} className={cn('grid gap-2 sm:grid-cols-2', className)}>
      {options.map((option, index) => {
        const selected = option.value === value
        const Icon = option.icon
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (index === 0 && !options.some((o) => o.value === value)) ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-60',
              focusRingClasses,
              selected
                ? 'border-accent/60 bg-accent/10'
                : 'border-primary-text/10 hover:border-primary-text/20 hover:bg-primary-text/[0.03]',
            )}
          >
            {Icon ? (
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-lg',
                  selected ? 'bg-accent text-on-emphasis' : 'bg-primary-text/[0.06] text-secondary-text',
                )}
                aria-hidden
              >
                <Icon size={15} />
              </span>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-primary-text">{option.title}</span>
              {option.description ? (
                <span className="mt-0.5 block text-xs leading-5 text-secondary-text">{option.description}</span>
              ) : null}
            </span>
            <span
              className={cn(
                'mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border-2',
                selected ? 'border-accent' : 'border-primary-text/25',
              )}
              aria-hidden
            >
              {selected ? <span className="size-1.5 rounded-full bg-accent" /> : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}
