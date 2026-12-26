// src/pages/admin/AdminPartnerCampaignsPage.tsx — campaigns grouped by kind: the ones of now, or the finished ones.
import { Megaphone, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { campaignAction, cloneCampaign, listBatches, listCampaigns, type CampaignAction } from '../../api/partnerWork.admin'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { PageSwitch } from '../../components/admin/partners/people/shared'
import { CampaignCard, EmptyTypeCard, Examples, PitchCard, type CampaignActions } from '../../components/admin/partners/work/CampaignCards'
import { CAMPAIGN_TYPES, newCampaignPath, type CampaignType } from '../../components/admin/partners/work/campaignTypes'
import { useDo, useWork } from '../../components/admin/partners/work/helpers'
import { ConfirmDialog } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { ADMIN_PARTNER_CAMPAIGNS_DONE_PATH, ADMIN_PARTNER_CAMPAIGNS_PATH, adminCampaignEditPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { CampaignListItem } from '../../types/partnerWorkAdmin'

const GRID = 'grid gap-4 md:grid-cols-2 xl:grid-cols-3'

export function AdminPartnerCampaignsPage({ mode }: { mode: 'active' | 'done' }) {
  const { t, pick, num } = useWork()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const campaigns = useApi((signal) => listCampaigns({ status: mode }, { signal }), [mode])
  const pitches = useApi((signal) => listBatches({ signal }), [mode])
  const { busy, run } = useDo(campaigns.reload)
  const [chooser, setChooser] = useState(false)
  const [closing, setClosing] = useState<CampaignListItem | null>(null)
  const [now] = useState(() => Date.now())
  const canUpdate = can('partners', 'update')
  const canApprove = can('partnerPayouts', 'update')
  const canCreate = can('partners', 'create')
  const active = mode === 'active'

  const ready = campaigns.data && pitches.data
  const failed = !ready && (campaigns.error || pitches.error)
  const rows = campaigns.data?.rows ?? []
  const batches = (pitches.data?.rows ?? []).filter((b) => (b.status === 'done') !== active)
  const count = (k: CampaignType) => (k === 'pitch' ? batches.length : rows.filter((c) => c.kind === k).length)
  const filled = CAMPAIGN_TYPES.filter((x) => count(x.key) > 0)
  const empty = active && canCreate ? CAMPAIGN_TYPES.filter((x) => count(x.key) === 0) : []

  const act = (c: CampaignListItem, a: CampaignAction, ok: string) => run(`${c._id}:${a}`, () => campaignAction(c._id, a), t(ok))
  const actions: CampaignActions = {
    busy,
    canUpdate,
    canCreate,
    canApprove,
    onOpen: (c) => void act(c, 'open', !canApprove ? 'work.toast.asked' : c.kind !== 'boost' && c.openAt && new Date(c.openAt) > new Date() ? 'work.toast.scheduled' : 'work.toast.opened'),
    onReopen: (c) => void act(c, 'reopen', 'work.toast.reopened'),
    onClose: setClosing,
    onCopy: (c) =>
      void run(`${c._id}:copy`, async () => {
        const r = await cloneCampaign(c._id)
        if (r.data?._id) navigate(adminCampaignEditPath(r.data._id))
      }),
  }

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('work.campaigns.title')}
        subtitle={t(active ? 'work.campaigns.subtitle' : 'work.campaigns.doneSubtitle')}
        actions={canCreate && active ? <AdminButton onClick={() => setChooser(true)}><Plus size={15} aria-hidden /> {t('work.campaigns.new')}</AdminButton> : undefined}
      />
      <PageSwitch
        label={t('work.campaigns.title')}
        items={[
          { to: ADMIN_PARTNER_CAMPAIGNS_PATH, label: t('work.campaigns.now'), on: active },
          { to: ADMIN_PARTNER_CAMPAIGNS_DONE_PATH, label: t('work.campaigns.over'), on: !active },
        ]}
      />

      {failed ? (
        <SectionCard><ErrorBlock onRetry={() => { campaigns.reload(); pitches.reload() }} /></SectionCard>
      ) : !ready ? (
        <LoadingBlock />
      ) : (
        <>
          {filled.length === 0 && empty.length === 0 && (
            <SectionCard><EmptyState bare icon={<Megaphone size={22} aria-hidden />} title={t(active ? 'work.campaigns.empty' : 'work.campaigns.doneEmpty')} /></SectionCard>
          )}
          {filled.map(({ key, icon: Icon, tile }) => (
            <section key={key} className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', tile)}><Icon size={18} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-bold text-primary-text">{t(`work.types.name_${key}`)} <span className="font-normal tabular-nums text-primary-text/60">{num(count(key))}</span></h2>
                  <p className="text-xs text-primary-text/65">{t(`work.types.help_${key}`)}</p>
                </div>
                {active && canCreate && (
                  <Link to={newCampaignPath(key)} className={cn('inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-medium text-accent hover:underline', focusRingClasses)}>
                    <Plus size={14} aria-hidden /> {t(key === 'pitch' ? 'work.types.newPitch' : 'work.types.another')}
                  </Link>
                )}
              </div>
              <div className={GRID}>
                {key === 'pitch'
                  ? batches.map((b) => <PitchCard key={b._id} b={b} now={now} />)
                  : rows.filter((c) => c.kind === key).map((c) => <CampaignCard key={c._id} c={c} now={now} actions={actions} />)}
              </div>
            </section>
          ))}
          {empty.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-base font-bold text-primary-text">{t(filled.length ? 'work.types.notTried' : 'work.types.startOne')}</h2>
              <div className={GRID}>{empty.map((x) => <EmptyTypeCard key={x.key} type={x.key} />)}</div>
            </section>
          )}
        </>
      )}

      <Dialog open={chooser} onClose={() => setChooser(false)} size="md" title={t('work.chooser.title')}>
        <div className="grid gap-3 sm:grid-cols-2">
          {CAMPAIGN_TYPES.map(({ key, icon: Icon, tile }) => (
            <div key={key} className="relative flex flex-col gap-2 rounded-2xl border border-primary-text/10 p-4 transition hover:border-accent hover:bg-accent/5">
              <span className={cn('flex size-10 items-center justify-center rounded-xl', tile)}><Icon size={20} aria-hidden /></span>
              <Link to={newCampaignPath(key)} onClick={() => setChooser(false)} className={cn('rounded text-base font-bold text-primary-text after:absolute after:inset-0 after:rounded-2xl', focusRingClasses)}>{t(`work.types.name_${key}`)}</Link>
              <span className="text-sm text-primary-text/65">{t(`work.types.help_${key}`)}</span>
              <div className="relative z-10"><Examples type={key} onPick={() => setChooser(false)} /></div>
            </div>
          ))}
        </div>
      </Dialog>

      <ConfirmDialog
        open={closing !== null}
        title={t('work.close.title', { name: closing ? pick(closing.titleAr, closing.titleEn) : '' })}
        lines={[t('work.close.l1'), t('work.close.l2', { n: closing?.counts.applied ?? 0 }), t('work.close.l3')]}
        confirmLabel={t('work.card.close')}
        cancelLabel={t('work.close.keep')}
        busy={busy !== null}
        onClose={() => setClosing(null)}
        onConfirm={() => {
          if (closing) void act(closing, 'close', 'work.toast.closed').then(() => setClosing(null))
        }}
      />
    </div>
  )
}
