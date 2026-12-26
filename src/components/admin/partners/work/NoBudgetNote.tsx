// Said wherever a budget can be set and is still empty: without one nothing stops the spending.
import { TriangleAlert } from 'lucide-react'
import { cn } from '../../../../lib/cn'
import { useWork } from './helpers'

export function NoBudgetNote({ className }: { className?: string }) {
  const { t } = useWork()
  return (
    <p role="status" className={cn('flex items-start gap-2 rounded-xl bg-support-warning/[0.12] px-3.5 py-2.5 text-sm leading-6 text-primary-text', className)} data-testid="no-budget">
      <TriangleAlert size={16} aria-hidden className="mt-1 shrink-0 text-support-warning" />
      {t('work.budget.noneWarning')}
    </p>
  )
}
