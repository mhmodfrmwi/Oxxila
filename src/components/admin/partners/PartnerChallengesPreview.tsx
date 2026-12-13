// src/components/admin/partners/PartnerChallengesPreview.tsx
//
// "Preview at the partner": the real storefront partner page (or just its challenges section),
// fed with the admin's settings / challenges and a sample order count, in light or dark.
import { ExternalLink, Moon, Sun } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { listPartnerChallenges } from '../../../api/partners'
import { ACCOUNT_PARTNER_PATH } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import type { CodeOrder, CommissionStatus, MyPartner, PartnerChallenge, PartnerSettings } from '../../../types/partner'
import { PartnerDashboard } from '../../partner/PartnerDashboard'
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

const SAMPLE_CUSTOMERS = {
  ar: ['أحمد م.', 'منى س.', 'كريم ع.', 'ندى ح.', 'محمد ي.', 'سلمى ر.'],
  en: ['Ahmed M.', 'Mona S.', 'Karim A.', 'Nada H.', 'Mohamed Y.', 'Salma R.'],
}
const SAMPLE_ORDER = 420
const DAY = 24 * 60 * 60 * 1000

/** Sample partner data built from the settings form (rate, minimum withdrawal) and an order count. */
function samplePartner(settings: PartnerSettings, orders: number, challenges: PartnerChallenge[], isAr: boolean, now: Date): MyPartner {
  const rate = Number(settings.partnerCommissionRate) || 0
  const per = Math.round(SAMPLE_ORDER * rate) / 100
  const earned = per * orders
  const statuses: CommissionStatus[] = ['pending', 'holding', 'available', 'available', 'holding', 'available']
  const list: CodeOrder[] = Array.from({ length: Math.min(orders, 6) }, (_, i) => {
    const status = statuses[i]
    return {
      _id: `sample-${i}`,
      orderId: null,
      orderStatus: status === 'pending' ? 'shipped' : 'delivered',
      customer: SAMPLE_CUSTOMERS[isAr ? 'ar' : 'en'][i],
      base: SAMPLE_ORDER,
      rate,
      boost: 0,
      amount: per,
      status,
      availableAt: status === 'holding' ? new Date(+now + settings.holdDays * DAY).toISOString() : null,
      createdAt: new Date(+now - i * 2 * DAY).toISOString(),
    }
  })
  const pending = Math.round(earned * 0.15)
  const holding = Math.round(earned * 0.3)
  const month = (back: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  }
  const progress = challenges
    .filter((c) => c.isActive)
    .map((c) => toPreviewProgress(c, orders, now))
    .filter((c) => !c.ended)
  return {
    isPartner: true,
    since: new Date(+now - 40 * DAY).toISOString(),
    code: 'SARA15',
    link: `${window.location.origin}/home?ref=SARA15`,
    discountType: 'percentage',
    discountValue: 10,
    balance: { pending, holding, available: Math.max(0, earned - pending - holding), inWithdrawal: 0, withdrawn: 0, earned },
    rate: { base: rate, boost: 0, total: rate, boostUntil: null, custom: false },
    minWithdrawal: Number(settings.partnerMinWithdrawal) || 0,
    holdDays: settings.holdDays,
    orderCount: orders,
    sales: orders * SAMPLE_ORDER,
    monthOrders: orders,
    monthCommission: earned,
    customers: Math.min(orders, 6),
    challengeEarnings: 0,
    challengesWonThisMonth: 0,
    challenges: progress,
    orders: list,
    history: [],
    withdrawals: [],
    payoutMethods: [],
    series: [5, 4, 3, 2, 1, 0].map((back) => ({ month: month(back), amount: back === 0 ? earned : 0, orders: back === 0 ? orders : 0 })),
  }
}

/** Program settings → the whole partner page, as a partner would see it with these values. */
export function PartnerDashboardPreview({
  open,
  onClose,
  settings,
}: {
  open: boolean
  onClose: () => void
  settings: PartnerSettings
}) {
  const { t, i18n } = useTranslation('partner')
  const isAr = i18n.language.startsWith('ar')
  const [orders, setOrders] = useState(8)
  const [theme, setTheme] = useState<PreviewTheme>('light')
  const [now] = useState(() => new Date())
  const [challenges, setChallenges] = useState<PartnerChallenge[]>([])

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    listPartnerChallenges({ signal: controller.signal })
      .then((r) => setChallenges(r.data ?? []))
      .catch(() => setChallenges([]))
    return () => controller.abort()
  }, [open])

  const data = useMemo(() => samplePartner(settings, orders, challenges, isAr, now), [settings, orders, challenges, isAr, now])

  return (
    <Dialog open={open} onClose={onClose} title={t('admin.preview.dashboardTitle')} description={t('admin.preview.dashboardSubtitle')} size="xl">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex min-w-[220px] flex-1 items-center gap-3 text-sm text-primary-text">
            <span className="shrink-0">{t('admin.preview.sales')}</span>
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
            <PartnerDashboard name={t('admin.preview.partnerName')} preview={data} />
          </div>
        </StorePreviewFrame>
        <p className="flex items-center gap-1.5 text-xs text-secondary-text">
          <ExternalLink size={13} aria-hidden />
          {t('admin.preview.dashboardNote')}
        </p>
      </div>
    </Dialog>
  )
}
