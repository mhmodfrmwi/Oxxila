// src/components/admin/ui/AdminButton.tsx
import { Loader2 } from 'lucide-react'
import { type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import {
  adminButtonClasses,
  type AdminButtonSize,
  type AdminButtonVariant,
} from './adminButtonStyles'

/** `outline` is kept as an alias of `secondary` for older call sites. */
type Variant = AdminButtonVariant | 'outline'

interface AdminButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: AdminButtonSize
  fullWidth?: boolean
  /** Shows a spinner and disables the button. */
  loading?: boolean
  children: ReactNode
}

export function AdminButton({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  className,
  type = 'button',
  disabled,
  children,
  ...props
}: AdminButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        adminButtonClasses({
          variant: variant === 'outline' ? 'secondary' : variant,
          size,
          fullWidth,
        }),
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null}
      {children}
    </button>
  )
}
