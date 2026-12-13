// src/components/admin/partners/PartnerChallengesPreview.tsx
//
// "Preview at the partner": the real storefront challenges section, fed with the admin's
// challenges and a sample order count, in the store's light or dark theme.
import { ExternalLink, Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ACCOUNT_PARTNER_PATH } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import type { PartnerChallenge } from '../../../types/partner'
import { toPreviewProgress, type ChallengeShape } from '../../../utils/partnerPreview'
import { ChallengePreviewCard, PartnerChallenges } from '../../partner/PartnerChallenges'
import { focusRingClasses } from '../../ui/interactionStyles'
import { Dialog } from '../ui/Dialog'
import { StorePreviewFrame } from '../ui/StorePreviewFrame'

type PreviewTheme = 'light' | 'dark'
function ThemeSwitch({ value, onChange }: { value: PreviewTheme; onChange: (v: PreviewTheme) => void }) {
  const { t } = useTranslation('partner')
  return (
    <div role="radiogroup" aria-label={t('admin.preview.theme')} className="inline-flex rounded-full border border-primary-text/10 p-0.5">
      {(['light', 'dark'] as const).map((v) => {
        const Icon = v === 'light' ? Sun : Moon
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            onClick={() => onChange(v)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors',
              value === v ? 'bg-accent text-white' : 'text-secondary-text hover:text-primary-text',
              focusRingClasses,
            )}
          >
            <Icon size={13} aria-hidden />
            {t(`admin.preview.${v}`)}
          </button>
        )
      })}
    </div>
  )
}

export function PartnerChallengesPreview({
  open,
  onClose,
  challenges,
}: {
  open: boolean
  onClose: () => void
  challenges: PartnerChallenge[]
}) {
  const { t } = useTranslation('partner')
  const [orders, setOrders] = useState(2)
  const [theme, setTheme] = useState<PreviewTheme>('light')
  const [now] = useState(() => new Date())

  const list = challenges
    .filter((c) => c.isActive)
    .map((c) => toPreviewProgress(c, orders, now))
    .filter((c) => !c.ended)
  const won = list.flatMap((c) => c.levels.filter((lv) => c.progress >= lv.target))
  const earned = won.filter((lv) => lv.rewardType === 'cash').reduce((s, lv) => s + lv.value, 0)

  return (
    <Dialog open={open} onClose={onClose} title={t('admin.preview.title')} description={t('admin.preview.subtitle')} size="xl">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex min-w-[220px] flex-1 items-center gap-3 text-sm text-primary-text">
            <span className="shrink-0">{t('admin.preview.orders')}</span>
            <input
              type="range"
              min={0}
              max={30}
              value={orders}
              onChange={(e) => setOrders(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
            <b className="w-8 text-center tabular-nums" dir="ltr">
              {orders}
            </b>
          </label>
          <ThemeSwitch value={theme} onChange={setTheme} />
        </div>
        <StorePreviewFrame path={ACCOUNT_PARTNER_PATH} theme={theme} virtualWidth={900} className="min-w-0" bodyClassName="max-h-[60vh]">
          <div className="p-4">
            <PartnerChallenges challenges={list} earned={earned} wonThisMonth={won.length} />
          </div>
        </StorePreviewFrame>
        <p className="flex items-center gap-1.5 text-xs text-secondary-text">
          <ExternalLink size={13} aria-hidden />
          {t('admin.preview.note')}
        </p>
      </div>
    </Dialog>
  )
}

/** Small live card inside the challenge dialog: the challenge being built, as the partner sees it. */
export function ChallengeLivePreview({ challenge }: { challenge: ChallengeShape }) {
  const { t } = useTranslation('partner')
  const [theme, setTheme] = useState<PreviewTheme>('light')
  const [now] = useState(() => new Date())
  const first = Math.min(...challenge.levels.map((l) => l.target).filter((n) => n > 0), 3)
  const c = toPreviewProgress(challenge, Math.max(0, Math.floor(first / 2)), now)
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-primary-text">{t('admin.preview.live')}</span>
        <ThemeSwitch value={theme} onChange={setTheme} />
      </div>
      <StorePreviewFrame path={ACCOUNT_PARTNER_PATH} theme={theme} virtualWidth={620} className="min-w-0">
        <div className="p-3 [&>*:first-child]:mt-0">
          <ChallengePreviewCard c={c} />
        </div>
      </StorePreviewFrame>
    </div>
  )
}
