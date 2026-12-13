// src/components/admin/top-bar/TopBarSwitch.tsx
//
// "Show in the top bar" switch for promotion / offer / coupon forms and list rows.
import { Megaphone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ADMIN_MARKETING_TOP_BAR_PATH } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

/** Big switch row used inside drawers. */
export function TopBarSwitchRow({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className={cn('flex items-start gap-3 rounded-2xl border p-3.5 transition-colors', checked ? 'border-accent/40 bg-accent/[0.07]' : 'border-primary-text/10 bg-card')}>
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', checked ? 'bg-accent text-white' : 'bg-primary-text/[0.07] text-primary-text/60')}>
        <Megaphone size={17} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-primary-text">{t('admin.topBar.switch.label')}</span>
        <span className="mt-0.5 block text-xs text-primary-text/55">{t('admin.topBar.switch.hint')}</span>
        <Link to={ADMIN_MARKETING_TOP_BAR_PATH} className={cn('mt-1 inline-block text-xs text-accent hover:underline', focusRingClasses)}>
          {t('admin.topBar.switch.manage')}
        </Link>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={t('admin.topBar.switch.label')}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-accent' : 'bg-primary-text/25', focusRingClasses)}
      >
        <span className={cn('absolute top-1 size-4 rounded-full bg-white shadow transition-all', checked ? 'end-1' : 'start-1')} />
      </button>
    </div>
  )
}

/** Small chip for list rows ("في البانر" / "مش في البانر"), clickable when onToggle is set. */
export function TopBarChip({ shown, onToggle }: { shown: boolean; onToggle?: () => void }) {
  const { t } = useTranslation()
  const cls = cn(
    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
    shown ? 'bg-accent/12 text-accent' : 'bg-primary-text/[0.06] text-primary-text/55',
  )
  const body = (
    <>
      <Megaphone size={11} aria-hidden />
      {shown ? t('admin.topBar.chip.on') : t('admin.topBar.chip.off')}
    </>
  )
  if (!onToggle) return <span className={cls}>{body}</span>
  return (
    <button
      type="button"
      role="switch"
      aria-checked={shown}
      onClick={onToggle}
      title={shown ? t('admin.topBar.chip.hide') : t('admin.topBar.chip.show')}
      className={cn(cls, 'hover:brightness-110', focusRingClasses)}
    >
      {body}
    </button>
  )
}
