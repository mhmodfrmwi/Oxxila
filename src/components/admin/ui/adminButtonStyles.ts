// src/components/admin/ui/adminButtonStyles.ts
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

export type AdminButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type AdminButtonSize = 'sm' | 'md' | 'lg'

const variantClasses: Record<AdminButtonVariant, string> = {
  primary:
    'bg-accent text-on-emphasis shadow-[0_1px_0_0_rgb(255_255_255/0.18)_inset,0_6px_16px_-6px_var(--admin-glow)] hover:bg-accent/90 active:bg-accent/85',
  secondary:
    'border border-border-subtle bg-card text-primary-text hover:border-primary-text/20 hover:bg-[var(--admin-nav-hover-bg)]',
  ghost: 'text-secondary-text hover:bg-[var(--admin-nav-hover-bg)] hover:text-primary-text',
  danger:
    'border border-support-error/25 bg-support-error/10 text-support-error hover:bg-support-error/15',
}

const sizeClasses: Record<AdminButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-10 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-11 gap-2 rounded-xl px-5 text-sm',
}

/** One button look for the whole admin — use via <AdminButton> or on links / raw buttons. */
export function adminButtonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
}: {
  variant?: AdminButtonVariant
  size?: AdminButtonSize
  fullWidth?: boolean
} = {}): string {
  return cn(
    'inline-flex shrink-0 items-center justify-center font-semibold whitespace-nowrap select-none',
    '[font-family:var(--admin-font-sans)] [&_svg]:shrink-0',
    'transition-[background-color,border-color,color,box-shadow] duration-150',
    'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
    focusRingClasses,
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && 'w-full',
  )
}
