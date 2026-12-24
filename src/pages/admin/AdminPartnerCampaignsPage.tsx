// src/pages/admin/AdminPartnerCampaignsPage.tsx — campaigns grouped by kind: the live ones, or the finished ones.
import { Megaphone, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { campaignAction, listBatches, listCampaigns, type CampaignAction } from '../../api/partnerWork.admin'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { CampaignTypeCard, PitchTypeCard, type CampaignActions } from '../../components/admin/partners/work/CampaignTypeCards'
import { CAMPAIGN_TYPES, examplesOf, newCampaignPath, type CampaignType } from '../../components/admin/partners/work/campaignTypes'
import { useDo, useWork } from '../../components/admin/partners/work/helpers'
import { ConfirmDialog } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { CampaignListItem } from '../../types/partnerWorkAdmin'

export function AdminPartnerCampaignsPage({ mode }: { mode: 'active' | 'done' }) {
  const { t, pick, num } = useWork()
  const { can } = useAdminPermissions()
  const campaigns = useApi((signal) => listCampaigns({ status: mode }, { signal }), [mode])
  const pitches = useApi((signal) => listBatches({ signal }), [mode])
  const { busy, run } = useDo(campaigns.reload)
  const [filter, setFilter] = useState<CampaignType | 'all'>('all')
  const [chooser, setChooser] = useState(false)
  const [closing, setClosing] = useState<CampaignListItem | null>(null)
  const [now] = useState(() => Date.now())
  const canUpdate = can('partners', 'update')
  const canApprove = can('partnerPayouts', 'update')
  const canCreate = can('partners', 'create') && mode === 'active'

  const ready = campaigns.data && pitches.data
  const failed = !ready && (campaigns.error || pitches.error)
  const rows = campaigns.data?.rows ?? []
  const batches = (pitches.data?.rows ?? []).filter((b) => (b.status === 'done') === (mode === 'done'))
  const count = (k: CampaignType) => (k === 'pitch' ? batches.length : rows.filter((c) => c.kind === k).length)
  const total = rows.length + batches.length
  // The live page always shows every kind (with its examples); the finished page only what exists.
  const shown = CAMPAIGN_TYPES.filter((x) => (filter === 'all' ? mode === 'active' || count(x.key) > 0 : x.key === filter))

  const act = (c: CampaignListItem, a: CampaignAction, ok: string) => run(`${c._id}:${a}`, () => campaignAction(c._id, a), t(ok))
  const actions: CampaignActions = {
    busy,
    canUpdate,
    canApprove,
    onOpen: (c) => void act(c, 'open', canApprove ? 'work.toast.opened' : 'work.toast.asked'),
    onReopen: (c) => void act(c, 'reopen', 'work.toast.reopened'),
    onClose: setClosing,
  }

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t(mode === 'active' ? 'work.campaigns.title' : 'work.campaigns.doneTitle')}
        subtitle={t(mode === 'active' ? 'work.campaigns.subtitle' : 'work.campaigns.doneSubtitle')}
        actions={
          canCreate ? (
            <AdminButton onClick={() => setChooser(true)}>
              <Plus size={15} aria-hidden /> {t('work.campaigns.new')}
            </AdminButton>
          ) : undefined
        }
      />

      {failed ? (
        <SectionCard><ErrorBlock onRetry={() => { campaigns.reload(); pitches.reload() }} /></SectionCard>
      ) : !ready ? (
        <LoadingBlock />
      ) : mode === 'done' && total === 0 ? (
        <SectionCard><EmptyState bare icon={<Megaphone size={22} aria-hidden />} title={t('work.campaigns.doneEmpty')} /></SectionCard>
      ) : (
        <>
          <div role="group" aria-label={t('work.types.filter')} className="flex flex-wrap gap-2">
            {(['all', ...CAMPAIGN_TYPES.map((x) => x.key)] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={filter === k}
                onClick={() => setFilter(k)}
                className={cn('rounded-full border px-3.5 py-1.5 text-sm transition-colors', filter === k ? 'border-accent/50 bg-accent/10 font-bold text-accent' : 'border-primary-text/10 text-primary-text/75 hover:border-primary-text/25')}
              >
                {t(`work.types.name_${k}`)} <span className="tabular-nums opacity-70">{num(k === 'all' ? total : count(k))}</span>
              </button>
            ))}
          </div>

          {shown.map(({ key, icon: Icon, tile }) => (
            <SectionCard key={key}>
              <div className="flex flex-wrap items-center gap-3">
                <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', tile)}><Icon size={20} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-bold text-primary-text">{t(`work.types.name_${key}`)}</h2>
                  <p className="text-sm text-primary-text/65">{t(`work.types.help_${key}`)}</p>
                </div>
              </div>
              {canCreate && (
                <div className="flex flex-wrap items-center gap-2">
                  {examplesOf(key).length > 0 && <span className="text-xs text-primary-text/60">{t('work.types.startFrom')}</span>}
                  {examplesOf(key).map((x) => (
                    <Link key={x} to={newCampaignPath(key, x)} className="rounded-lg border border-dashed border-primary-text/25 px-3 py-1.5 text-sm text-primary-text transition-colors hover:border-accent hover:text-accent">
                      {t(`work.types.ex_${x}`)}
                    </Link>
                  ))}
                  <Link to={newCampaignPath(key)} className="inline-flex items-center gap-1 px-2 py-1.5 text-sm font-medium text-accent hover:underline">
                    <Plus size={14} aria-hidden /> {t(examplesOf(key).length > 0 ? 'work.types.blank' : 'work.types.newPitch')}
                  </Link>
                </div>
              )}
              {count(key) === 0 ? (
                <p className="text-sm text-primary-text/55">{t('work.types.none')}</p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {key === 'pitch'
                    ? batches.map((b) => <PitchTypeCard key={b._id} b={b} now={now} />)
                    : rows.filter((c) => c.kind === key).map((c) => <CampaignTypeCard key={c._id} c={c} now={now} actions={actions} />)}
                </div>
              )}
            </SectionCard>
          ))}
        </>
      )}

      <Dialog open={chooser} onClose={() => setChooser(false)} size="md" title={t('work.chooser.title')}>
        <div className="grid gap-3 sm:grid-cols-2">
          {CAMPAIGN_TYPES.map(({ key, icon: Icon, tile }) => (
            <Link key={key} to={newCampaignPath(key)} onClick={() => setChooser(false)} className="flex flex-col gap-2 rounded-2xl border border-primary-text/10 p-4 transition hover:border-accent hover:bg-accent/5">
              <span className={cn('flex size-10 items-center justify-center rounded-xl', tile)}><Icon size={20} aria-hidden /></span>
              <span className="text-base font-bold text-primary-text">{t(`work.types.name_${key}`)}</span>
              <span className="text-sm text-primary-text/65">{t(`work.types.help_${key}`)}</span>
            </Link>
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
