// src/components/admin/ui/AdminField.tsx
import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { adminInputClass } from './adminInputStyles'

interface AdminFieldProps {
  label: ReactNode
  /** Plain-language explanation under the control. */
  help?: ReactNode
  error?: string | null
  /** Render the control; receives ids for label / description wiring. */
  children: (ids: { id: string; describedBy: string | undefined }) => ReactNode
  className?: string
  /** Optional element on the label's end side (e.g. a tag). */
  aside?: ReactNode
}

/** Label + control + help text + error, wired for screen readers. */
export function AdminField({ label, help, error, children, className, aside }: AdminFieldProps) {
  const id = useId()
  const helpId = `${id}-help`
  const errorId = `${id}-error`
  const describedBy = [help ? helpId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-primary-text">
          {label}
        </label>
        {aside}
      </div>
      {children({ id, describedBy })}
      {help ? (
        <p id={helpId} className="text-xs leading-5 text-secondary-text">
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs text-support-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

interface AdminNumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  value: number | string
  onValueChange: (value: string) => void
  /** Unit shown inside the field (e.g. "points", "EGP", "%"). */
  suffix?: ReactNode
}

/** Number field with a unit inside it. */
export function AdminNumberInput({ value, onValueChange, suffix, className, ...props }: AdminNumberInputProps) {
  return (
    <div className="relative">
      <input
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className={cn(adminInputClass, 'tabular-nums', suffix ? 'pe-16' : undefined, className)}
        {...props}
      />
      {suffix ? (
        <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs text-secondary-text">
          {suffix}
        </span>
      ) : null}
    </div>
  )
}
