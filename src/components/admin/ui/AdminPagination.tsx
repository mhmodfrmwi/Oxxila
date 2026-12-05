// src/components/admin/ui/AdminPagination.tsx
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

export interface AdminPaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  /** e.g. "Showing 10 of 42" — shown on the start side. */
  summary?: ReactNode
  loading?: boolean
  className?: string
}

/** Page numbers to show: first, last, current ±1, with gaps marked as null. */
function pageWindow(page: number, total: number): (number | null)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set([1, total, page - 1, page, page + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: (number | null)[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null)
    out.push(p)
  })
  return out
}

const pageButton =
  'inline-flex size-8 items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-40'

/** Figma footer: Previous = quiet outline, Next = accent tint. */
const stepButton =
  'inline-flex h-8 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:pointer-events-none disabled:opacity-40 sm:px-3'

/** One pagination footer for every admin table. */
export function AdminPagination({
  page,
  totalPages,
  onPageChange,
  summary,
  loading = false,
  className,
}: AdminPaginationProps) {
  const { t, i18n } = useTranslation()
  const format = (n: number) => new Intl.NumberFormat(i18n.language).format(n)
  const pages = Math.max(totalPages, 1)

  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', className)}>
      <p className="text-xs text-primary-text/45 tabular-nums" aria-live="polite">
        {summary}
      </p>
      {pages > 1 ? (
        <nav className="flex items-center gap-1.5" aria-label={t('admin.table.paginationAria')}>
          <button
            type="button"
            className={cn(stepButton, 'border border-primary-text/10 bg-primary-text/5 text-primary-text/70 hover:bg-primary-text/10 hover:text-primary-text', focusRingClasses)}
            disabled={page <= 1 || loading}
            onClick={() => onPageChange(page - 1)}
            aria-label={t('admin.table.prev')}
          >
            <ChevronLeft size={14} className="rtl:-scale-x-100" aria-hidden />
            <span className="hidden sm:inline">{t('admin.table.prev')}</span>
          </button>
          <span className="px-2 text-xs text-secondary-text tabular-nums sm:hidden">
            {t('admin.table.pageOf', { page: format(page), total: format(pages) })}
          </span>
          <span className="hidden items-center gap-1 sm:flex">
            {pageWindow(page, pages).map((p, i) =>
              p == null ? (
                <span key={`gap-${i}`} className="w-5 text-center text-xs text-secondary-text" aria-hidden>
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  disabled={loading}
                  onClick={() => p !== page && onPageChange(p)}
                  aria-current={p === page ? 'page' : undefined}
                  aria-label={t('admin.table.goToPage', { page: format(p) })}
                  className={cn(
                    pageButton,
                    focusRingClasses,
                    p === page
                      ? 'bg-accent/20 text-accent'
                      : 'text-secondary-text hover:bg-[var(--admin-nav-hover-bg)] hover:text-primary-text',
                  )}
                >
                  {format(p)}
                </button>
              ),
            )}
          </span>
          <button
            type="button"
            className={cn(stepButton, 'border border-accent/25 bg-accent/20 text-accent hover:bg-accent/30', focusRingClasses)}
            disabled={page >= pages || loading}
            onClick={() => onPageChange(page + 1)}
            aria-label={t('admin.table.next')}
          >
            <span className="hidden sm:inline">{t('admin.table.next')}</span>
            <ChevronRight size={14} className="rtl:-scale-x-100" aria-hidden />
          </button>
        </nav>
      ) : null}
    </div>
  )
}
