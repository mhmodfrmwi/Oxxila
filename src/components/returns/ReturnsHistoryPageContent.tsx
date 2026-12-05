// src/components/returns/ReturnsHistoryPageContent.tsx
import { PackageOpen, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { ReturnRefundStatus } from '../../api/returns'
import { accountSettingsPath } from '../../config/routes'
import { useReturnsHistoryPage } from '../../hooks/useReturnsHistoryPage'
import { cn } from '../../lib/cn'
import { FormMessage } from '../auth/FormMessage'
import { Heading } from '../ui/Heading'
import { focusRingClasses } from '../ui/interactionStyles'
import { ReturnHistoryCard } from './ReturnHistoryCard'

type HistoryFilter = 'all' | 'inProgress' | 'refunded' | 'rejected'

const FILTER_STATUSES: Record<HistoryFilter, ReadonlySet<ReturnRefundStatus> | null> = {
  all: null,
  inProgress: new Set(['pending', 'approved', 'picked_up', 'received']),
  refunded: new Set(['refunded']),
  rejected: new Set(['rejected']),
}

const FILTERS: HistoryFilter[] = ['all', 'inProgress', 'refunded', 'rejected']

function ReturnsHistorySkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1].map((index) => (
        <div key={index} className="h-72 animate-pulse rounded-3xl bg-surface-muted" />
      ))}
    </div>
  )
}

/** "My returns" — rendered inside AccountLayout (sidebar shell). */
export function ReturnsHistoryPageContent() {
  const { t } = useTranslation()
  const { returns, loading, error } = useReturnsHistoryPage()
  const [filter, setFilter] = useState<HistoryFilter>('all')

  const counts = useMemo(() => {
    const result: Record<HistoryFilter, number> = { all: returns.length, inProgress: 0, refunded: 0, rejected: 0 }
    for (const entry of returns) {
      for (const key of FILTERS) {
        const statuses = FILTER_STATUSES[key]
        if (statuses?.has(entry.refundStatus)) result[key] += 1
      }
    }
    return result
  }, [returns])

  const visible = useMemo(() => {
    const statuses = FILTER_STATUSES[filter]
    return statuses ? returns.filter((entry) => statuses.has(entry.refundStatus)) : returns
  }, [filter, returns])

  const newReturnLink = (
    <Link
      to={accountSettingsPath('returns')}
      className={cn(
        'inline-flex min-h-10 items-center gap-2 rounded-full bg-button-primary px-5 text-sm text-on-emphasis transition-colors hover:bg-button-primary-hover',
        focusRingClasses,
      )}
    >
      <Plus size={16} aria-hidden />
      {t('returnsHistory.newReturn')}
    </Link>
  )

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Heading variant="page">{t('returnsHistory.title')}</Heading>
          <p className="mt-2 text-sm text-secondary-text sm:text-base">{t('returnsHistory.subtitle')}</p>
        </div>
        {returns.length > 0 && newReturnLink}
      </header>

      {loading ? (
        <ReturnsHistorySkeleton />
      ) : error ? (
        <FormMessage message={error} />
      ) : returns.length === 0 ? (
        <div className="flex min-h-[16rem] flex-col items-center justify-center rounded-3xl border border-dashed border-border-subtle px-6 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent/10 text-accent">
            <PackageOpen size={26} strokeWidth={1.5} aria-hidden />
          </span>
          <h2 className="mt-4 font-serif text-lg text-primary-text">{t('returnsHistory.emptyTitle')}</h2>
          <p className="mb-6 mt-2 max-w-md text-sm text-secondary-text">{t('returnsHistory.emptyMessage')}</p>
          {newReturnLink}
        </div>
      ) : (
        <>
          <div
            className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1"
            role="group"
            aria-label={t('returnsHistory.filters.aria')}
          >
            {FILTERS.map((key) => {
              const selected = key === filter
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(key)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors',
                    focusRingClasses,
                    selected
                      ? 'border-button-primary bg-button-primary text-on-emphasis'
                      : 'border-border-subtle text-secondary-text hover:border-button-primary hover:text-primary-text',
                  )}
                >
                  {t(`returnsHistory.filters.${key}`)}
                  <span
                    className={cn(
                      'rounded-full px-1.5 text-xs tabular-nums',
                      selected ? 'bg-on-emphasis/20' : 'bg-input',
                    )}
                  >
                    {counts[key]}
                  </span>
                </button>
              )
            })}
          </div>

          {visible.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-border-subtle px-6 py-10 text-center text-sm text-secondary-text">
              {t('returnsHistory.emptyFiltered')}
            </p>
          ) : (
            <div className="space-y-4">
              {visible.map((entry) => (
                <ReturnHistoryCard key={entry._id} returnRequest={entry} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
