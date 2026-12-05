// src/components/admin/ui/AdminInitialsAvatar.tsx
import { cn } from '../../../lib/cn'

interface AdminInitialsAvatarProps {
  initials: string
  size?: 'sm' | 'md'
  className?: string
}

const sizeClasses = {
  sm: 'size-8 text-[0.6875rem]',
  md: 'size-10 text-[0.6875rem]',
} as const

export function AdminInitialsAvatar({
  initials,
  size = 'sm',
  className,
}: AdminInitialsAvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full',
        'bg-[rgb(97_95_255_/_0.2)] font-bold text-accent',
        sizeClasses[size],
        className,
      )}
      aria-hidden
    >
      {initials}
    </span>
  )
}
