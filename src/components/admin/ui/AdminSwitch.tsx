// src/components/admin/ui/AdminSwitch.tsx
import type { ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

interface AdminSwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  description?: ReactNode
  disabled?: boolean
  className?: string
}

/** On/off switch with a label and an optional explanation. */
export function AdminSwitch({ checked, onChange, label, description, disabled = false, className }: AdminSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex w-full items-start gap-3 rounded-xl text-start disabled:cursor-not-allowed disabled:opacity-60',
        focusRingClasses,
        className,
      )}
    >
      <span
        className={cn(
          'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-accent' : 'bg-primary-text/15',
        )}
        aria-hidden
      >
        <span
          className={cn(
            'absolute size-5 rounded-full bg-white shadow transition-transform',
            checked ? 'translate-x-[1.375rem] rtl:-translate-x-[1.375rem]' : 'translate-x-0.5 rtl:-translate-x-0.5',
          )}
          style={{ insetInlineStart: 0 }}
        />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-primary-text">{label}</span>
        {description ? <span className="mt-0.5 block text-xs leading-5 text-secondary-text">{description}</span> : null}
      </span>
    </button>
  )
}
