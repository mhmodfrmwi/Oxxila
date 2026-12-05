// src/components/admin/dashboard/DashboardAttentionStrip.tsx
import { AlertTriangle, CheckCircle2, ChevronRight, RotateCcw, ShoppingCart, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ADMIN_PRODUCTS_PATH,
  ADMIN_RETURNS_PATH,
  ADMIN_SETTINGS_PATH,
} from '../../../config/routes'
import { useAdminPendingReturns } from '../../../hooks/useAdminPendingReturns'
import { useAdminPermissions } from '../../../hooks/useAdminPermissions'
import { cn } from '../../../lib/cn'
import { formatDashboardNumber } from '../../../utils/adminDashboardFormat'
import { focusRingClasses } from '../../ui/interactionStyles'
import { Skeleton } from '../ui/Skeleton'

type Tone = 'warning' | 'danger' | 'accent'

interface Tile {
  id: string
  icon: LucideIcon
  tone: Tone
  count: number
  label: string
  detail: string
  to?: string
  loading: boolean
}

const TONE_CLASSES: Record<Tone, string> = {
  warning: 'bg-support-warning/12 text-support-warning',
  danger: 'bg-support-error/12 text-support-error',
  accent: 'bg-accent/12 text-accent',
}

interface DashboardAttentionStripProps {
  lowStockAlerts: number | null
  activeCarts: number | null
  loading?: boolean
}

/** "Needs attention" tiles — compact, clickable, quiet "all clear" state at zero. */
export function DashboardAttentionStrip({
  lowStockAlerts,
  activeCarts,
  loading = false,
}: DashboardAttentionStripProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language
  const { can } = useAdminPermissions()
  const returns = useAdminPendingReturns(1)

  const tiles: Tile[] = []
  if (returns.allowed) {
    tiles.push({
      id: 'returns',
      icon: RotateCcw,
      tone: 'warning',
      count: returns.count,
      label: t('admin.dashboard.attention.returns.label'),
      detail: returns.count
        ? t('admin.dashboard.attention.returns.detail', { count: returns.count })
        : t('admin.dashboard.attention.allClear'),
      to: ADMIN_RETURNS_PATH,
      loading: returns.loading,
    })
  }
  if (lowStockAlerts != null || loading) {
    tiles.push({
      id: 'lowStock',
      icon: AlertTriangle,
      tone: 'danger',
      count: lowStockAlerts ?? 0,
      label: t('admin.dashboard.attention.lowStock.label'),
      detail: lowStockAlerts
        ? t('admin.dashboard.attention.lowStock.detail', { count: lowStockAlerts })
        : t('admin.dashboard.attention.allClear'),
      to: can('products', 'read') ? ADMIN_PRODUCTS_PATH : undefined,
      loading,
    })
  }
  if (activeCarts != null || loading) {
    tiles.push({
      id: 'carts',
      icon: ShoppingCart,
      tone: 'accent',
      count: activeCarts ?? 0,
      label: t('admin.dashboard.attention.carts.label'),
      detail: activeCarts
        ? t('admin.dashboard.attention.carts.detail', { count: activeCarts })
        : t('admin.dashboard.attention.allClear'),
      to: can('settings', 'read') ? ADMIN_SETTINGS_PATH : undefined,
      loading,
    })
  }

  if (tiles.length === 0) return null

  return (
    <section aria-labelledby="dashboard-attention-title" className="flex w-full min-w-0 flex-col gap-3">
      <h2 id="dashboard-attention-title" className="admin-label px-1">
        {t('admin.dashboard.attention.title')}
      </h2>
      <ul
        className={cn(
          '-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1 sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0',
          tiles.length >= 3 ? 'sm:grid-cols-3' : tiles.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-1',
        )}
      >
        {tiles.map((tile) => {
          const clear = !tile.loading && tile.count === 0
          const Icon = clear ? CheckCircle2 : tile.icon
          const body = (
            <>
              <span
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-xl',
                  clear ? 'bg-support-success/12 text-support-success' : TONE_CLASSES[tile.tone],
                )}
                aria-hidden
              >
                <Icon size={18} strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs text-secondary-text">{tile.label}</span>
                {tile.loading ? (
                  <Skeleton className="mt-1 h-5 w-24" />
                ) : (
                  <span className="flex items-baseline gap-2">
                    <span className="text-xl font-bold tabular-nums text-primary-text">
                      {formatDashboardNumber(tile.count, locale)}
                    </span>
                    <span className={cn('truncate text-xs', clear ? 'text-support-success' : 'text-secondary-text')}>
                      {tile.detail}
                    </span>
                  </span>
                )}
              </span>
              {tile.to ? (
                <ChevronRight
                  size={16}
                  className="shrink-0 text-secondary-text transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                  aria-hidden
                />
              ) : null}
            </>
          )
          const tileClass = cn(
            'admin-glass group flex h-full min-w-[15rem] items-center gap-3 rounded-[var(--admin-radius-lg)] px-4 py-3.5 sm:min-w-0',
            !clear && !tile.loading && 'ring-1 ring-inset ring-[var(--admin-nav-active-border)]',
          )
          return (
            <li key={tile.id} className="snap-start">
              {tile.to ? (
                <Link
                  to={tile.to}
                  className={cn(tileClass, 'transition-colors hover:bg-[var(--admin-nav-hover-bg)]', focusRingClasses)}
                >
                  {body}
                </Link>
              ) : (
                <div className={tileClass}>{body}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
