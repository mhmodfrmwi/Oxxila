// src/components/admin/ui/AdminTabs.tsx
import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

export interface AdminTabItem<T extends string> {
  value: T
  label: ReactNode
  /** Optional count chip (e.g. filtered total). */
  count?: number | null
}

interface AdminTabsProps<T extends string> {
  items: readonly AdminTabItem<T>[]
  value: T
  onChange: (value: T) => void
  'aria-label': string
  disabled?: boolean
  className?: string
  /** Pass to wire `aria-controls` / ids: tab id = `${idPrefix}-${value}`, panel = `${idPrefix}-panel-${value}`. */
  idPrefix?: string
}

/**
 * In-page filter tabs (Figma underline style) — the one look for status / segment / type filters.
 * Route-level sections live in the top bar (<AdminSubTabs>).
 */
export function AdminTabs<T extends string>({
  items,
  value,
  onChange,
  'aria-label': ariaLabel,
  disabled = false,
  className,
  idPrefix,
}: AdminTabsProps<T>) {
  const { i18n } = useTranslation()
  const listRef = useRef<HTMLDivElement>(null)
  const rtl = i18n.dir() === 'rtl'

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const next = rtl ? 'ArrowLeft' : 'ArrowRight'
    const prev = rtl ? 'ArrowRight' : 'ArrowLeft'
    if (![next, prev, 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const index = items.findIndex((item) => item.value === value)
    let target = index
    if (event.key === next) target = (index + 1) % items.length
    if (event.key === prev) target = (index - 1 + items.length) % items.length
    if (event.key === 'Home') target = 0
    if (event.key === 'End') target = items.length - 1
    onChange(items[target].value)
    const tabs = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    tabs?.[target]?.focus()
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={cn(
        'admin-table-scroll flex w-full max-w-full gap-6 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_0_color-mix(in_srgb,var(--primary-text)_10%,transparent)]',
        className,
      )}
    >
      {items.map((item) => {
        const selected = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            id={idPrefix ? `${idPrefix}-${item.value}` : undefined}
            aria-controls={idPrefix ? `${idPrefix}-panel-${item.value}` : undefined}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-10 shrink-0 items-center gap-2 border-b-2 text-sm font-medium whitespace-nowrap transition-colors',
              focusRingClasses,
              selected
                ? 'border-accent text-accent'
                : 'border-transparent text-primary-text/50 hover:text-primary-text',
              'disabled:cursor-not-allowed disabled:opacity-60',
            )}
          >
            {item.label}
            {item.count != null ? (
              <span
                className={cn(
                  'min-w-5 rounded-full px-1.5 text-center text-[0.6875rem] leading-4 font-semibold tabular-nums',
                  selected ? 'bg-accent/20 text-accent' : 'bg-primary-text/8 text-primary-text/55',
                )}
              >
                {new Intl.NumberFormat(i18n.language).format(item.count)}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
