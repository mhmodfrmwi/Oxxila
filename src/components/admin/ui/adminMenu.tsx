// src/components/admin/ui/adminMenu.tsx
import { MoreHorizontal } from 'lucide-react'
import { type ButtonHTMLAttributes, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { adminMenuItemClass, adminMenuItemIconClass, type AdminMenuItemVariant } from './adminMenuStyles'

export function AdminMenuItemIcon({ children }: { children: ReactNode }) {
  return <span className={adminMenuItemIconClass}>{children}</span>
}

type AdminMenuItemProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode
  variant?: AdminMenuItemVariant
}

export function AdminMenuItem({
  icon,
  variant = 'default',
  className,
  children,
  type = 'button',
  ...props
}: AdminMenuItemProps) {
  return (
    <button type={type} className={cn(adminMenuItemClass(variant), className)} {...props}>
      {icon ? <AdminMenuItemIcon>{icon}</AdminMenuItemIcon> : null}
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  )
}

type AdminMenuLinkItemProps = ComponentPropsWithoutRef<'a'> & {
  icon?: ReactNode
  variant?: AdminMenuItemVariant
}

export function AdminMenuLinkItem({
  icon,
  variant = 'default',
  className,
  children,
  ...props
}: AdminMenuLinkItemProps) {
  return (
    <a className={cn(adminMenuItemClass(variant), className)} {...props}>
      {icon ? <AdminMenuItemIcon>{icon}</AdminMenuItemIcon> : null}
      <span className="min-w-0 flex-1">{children}</span>
    </a>
  )
}

type AdminMenuTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  open?: boolean
}

export function AdminMenuTrigger({
  open = false,
  className,
  children,
  type = 'button',
  ...props
}: AdminMenuTriggerProps) {
  return (
    <button
      type={type}
      aria-haspopup="menu"
      className={cn(
        'inline-flex size-10 items-center justify-center rounded-xl text-primary-text/70',
        'border border-transparent transition-colors hover:bg-primary-text/10 hover:text-primary-text',
        open && 'border-[rgba(163,148,255,0.55)] bg-primary-text/10 text-primary-text',
        focusRingClasses,
        className,
      )}
      {...props}
    >
      {children ?? <MoreHorizontal size={20} aria-hidden />}
    </button>
  )
}
