// src/components/admin/ui/adminInputStyles.ts
import { cn } from '../../../lib/cn'

/** Shared look for admin text / number inputs. */
export const adminInputClass = cn(
  'h-10 w-full rounded-xl border border-primary-text/10 bg-primary-text/[0.04] px-3 text-sm text-primary-text',
  'placeholder:text-primary-text/35 transition-colors hover:border-primary-text/20',
  'focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/25',
  'disabled:cursor-not-allowed disabled:opacity-60',
)
