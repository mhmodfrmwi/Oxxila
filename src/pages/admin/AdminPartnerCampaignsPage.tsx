// src/pages/admin/AdminPartnerCampaignsPage.tsx — campaigns: the live ones, or the finished ones.
import { Gift, Lightbulb, Megaphone, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { campaignAction, listBatches, listCampaigns, type CampaignAction } from '../../api/partnerWork.admin'
import { AdminPageHeader, ErrorBlock, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useDo, useWork } from '../../components/admin/partners/work/helpers'
import { BatchStatePill, CampaignStatePill, ConfirmDialog } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { ADMIN_PARTNER_CAMPAIGN_NEW_PATH, ADMIN_PARTNER_PR_NEW_PATH, adminBatchPath, adminCampaignEditPath, adminCampaignPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { CampaignListItem } from '../../types/partnerWorkAdmin'

export function AdminPartnerCampaignsPage({ mode }: { mode: 'active' | 'done' }) {
  const { t, pick, money, date, num } = useWork()
  const { can } = useAdminPermissions()
  const { data, error, loading, reload } = useApi((signal) => listCampaigns({ status: mode }, { signal }), [mode])
  const { data: batchData } = useApi((signal) => listBatches({ signal }), [mode])
  const { busy, run } = useDo(reload)
  const [chooser, setChooser] = useState(false)
  const [closing, setClosing] = useState<CampaignListItem | null>(null)
  const canUpdate = can('partners', 'update')
  const canCreate = can('partners', 'create')
  const rows = data?.rows ?? []
  const batches = (batchData?.rows ?? []).filter((b) => (b.status === 'done') === (mode === 'done'))

  const act = (c: CampaignListItem, a: CampaignAction, ok: string) => run(`${c._id}:${a}`, () => campaignAction(c._id, a), t(ok))

  function need(c: CampaignListItem) {
    if (c.kind === 'content' && c.need?.content) {
      const types = c.need.content.types.map((x) => t(`work.contentType.${x}`)).join(' + ')
      return t('work.need.content', { types, count: c.need.content.count })
    }
    if (c.kind === 'sales' && c.need?.sales) return t(`work.need.sales_${c.need.sales.metric}`, { target: num(c.need.sales.target), days: c.need.sales.days })
    if (c.kind === 'boost') return t('work.need.boost', { n: c.boost?.extraRate ?? c.need?.boost?.extraRate ?? 0 })
    return '—'
  }
  function perPartner(c: CampaignListItem) {
    if (c.kind === 'boost') {
      const used = c.boost?.used
      return c.boost?.budget != null ? t('work.card.budget', { used: money(used ?? 0), budget: money(c.boost.budget) }) : t('work.card.noBudget')
    }
    const parts: string[] = []
    if (c.reward?.cash) parts.push(money(c.reward.cash))
    for (const b of c.reward?.bundle ?? []) parts.push(`${b.qty > 1 ? `${b.qty} × ` : ''}${pick(b.product.nameAr, b.product.nameEn)}`)
    return parts.length ? parts.join(' + ') : '—'
  }
  function applicants(c: CampaignListItem) {
    if (c.kind === 'boost') return t('work.card.boostProducts', { n: c.boost?.products.length ?? 0 })
    if (c.status === 'draft') return t('work.card.placesOnly', { n: c.places ?? 0 })
    return t('work.card.applicants', { n: c.counts.applied, places: c.places ?? 0 })
  }
  function when(c: CampaignListItem) {
    if (c.kind === 'boost') return c.endsAt ? t('work.card.endsAt', { d: date(c.endsAt) }) : '—'
    if (c.status === 'draft') return t('work.card.notOpenedYet')
    if (c.status === 'open') return t('work.card.applyUntil', { d: date(c.applyUntil) })
    if (c.status === 'closed') return t('work.card.closedAt', { d: date(c.applyUntil) })
    if (c.status === 'running') return t('work.card.resultAt', { d: date(c.resultAt) })
    return '—'
  }

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t(mode === 'active' ? 'work.campaigns.title' : 'work.campaigns.doneTitle')}
        subtitle={t(mode === 'active' ? 'work.campaigns.subtitle' : 'work.campaigns.doneSubtitle')}
        actions={
          mode === 'active' && canCreate ? (
            <AdminButton onClick={() => setChooser(true)}>
              <Plus size={15} aria-hidden /> {t('work.campaigns.new')}
            </AdminButton>
          ) : undefined
        }
      />

      {!data && loading && <LoadingBlock />}
      {!data && error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}
      {data && rows.length === 0 && batches.length === 0 && (
        <SectionCard>
          <EmptyState
            bare
            icon={<Megaphone size={22} aria-hidden />}
            title={t(mode === 'active' ? 'work.campaigns.empty' : 'work.campaigns.doneEmpty')}
            description={mode === 'active' ? t('work.campaigns.emptyHelp') : undefined}
            action={mode === 'active' && canCreate ? <AdminButton onClick={() => setChooser(true)}>{t('work.campaigns.new')}</AdminButton> : undefined}
          />
        </SectionCard>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {rows.map((c) => (
          <SectionCard key={c._id}>
            <div className="flex flex-wrap items-center gap-2">
              <CampaignStatePill status={c.status} />
              <Pill tone="accent">{t(`work.kind.${c.kind}`)}</Pill>
              {c.counts.undecided > 0 && c.status === 'closed' && <Pill tone="warning">{t('work.card.undecided', { n: c.counts.undecided })}</Pill>}
            </div>
            <div>
              <h2 className="text-base font-bold text-primary-text">{pick(c.titleAr, c.titleEn)}</h2>
              {(c.descAr || c.descEn) && <p className="mt-1 line-clamp-2 text-sm text-primary-text/65">{pick(c.descAr, c.descEn)}</p>}
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {(c.goalAr || c.goalEn) && (
                <div className="col-span-2">
                  <dt className="text-xs text-primary-text/50">{t('work.card.goal')}</dt>
                  <dd className="text-primary-text">{pick(c.goalAr, c.goalEn)}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-primary-text/50">{t('work.card.need')}</dt>
                <dd className="text-primary-text">{need(c)}</dd>
              </div>
              <div>
                <dt className="text-xs text-primary-text/50">{t(c.kind === 'boost' ? 'work.card.budgetLabel' : 'work.card.perPartner')}</dt>
                <dd className="text-primary-text">{perPartner(c)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-text/10 pt-3 text-sm text-primary-text/65">
              <span>{applicants(c)}</span>
              <span>{when(c)}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {(c.status === 'open' || c.status === 'closed') && (
                <Link to={adminCampaignPath(c._id)} className={adminButtonClasses()}>{t('work.card.pick')}</Link>
              )}
              {canUpdate && c.status === 'open' && (
                <AdminButton variant="secondary" onClick={() => setClosing(c)}>{t('work.card.close')}</AdminButton>
              )}
              {canUpdate && c.status === 'closed' && (
                <AdminButton variant="secondary" loading={busy === `${c._id}:reopen`} onClick={() => void act(c, 'reopen', 'work.toast.reopened')}>{t('work.card.reopen')}</AdminButton>
              )}
              {c.status === 'draft' && canUpdate && (
                <>
                  <Link to={adminCampaignEditPath(c._id)} className={adminButtonClasses()}>{t('work.card.continue')}</Link>
                  <AdminButton variant="secondary" loading={busy === `${c._id}:open`} onClick={() => void act(c, 'open', 'work.toast.opened')}>
                    {t(c.kind === 'boost' ? 'work.card.startBoost' : 'work.card.open')}
                  </AdminButton>
                </>
              )}
              {(c.status === 'running' || c.status === 'done' || c.status === 'cancelled') && (
                <Link to={adminCampaignPath(c._id)} className={adminButtonClasses({ variant: 'secondary' })}>{t('work.card.view')}</Link>
              )}
              {c.status === 'draft' && (
                <Link to={adminCampaignPath(c._id)} className={adminButtonClasses({ variant: 'ghost' })}>{t('work.card.view')}</Link>
              )}
            </div>
          </SectionCard>
        ))}
        {batches.map((b) => (
          <SectionCard key={`batch-${b._id}`}>
            <div className="flex flex-wrap items-center gap-2">
              <BatchStatePill status={b.status} />
              <Pill tone="warning"><Gift size={12} aria-hidden /> {t('work.pitch.badge')}</Pill>
              {b.status === 'closed' && b.counts.undecided > 0 && <Pill tone="warning">{t('work.card.undecided', { n: b.counts.undecided })}</Pill>}
            </div>
            <h2 className="text-base font-bold text-primary-text">{pick(b.titleAr, b.titleEn)}</h2>
            {(b.products ?? []).length > 0 && (
              <ul className="flex flex-wrap items-center gap-2" aria-label={t('work.pitch.products')}>
                {(b.products ?? []).slice(0, 6).map((p) => (
                  <li key={p._id} title={`${pick(p.nameAr, p.nameEn)} × ${p.units}`} className="relative size-11 overflow-hidden rounded-lg border border-primary-text/10 bg-primary-text/[0.04]">
                    {p.image ? <img src={p.image} alt="" loading="lazy" className="size-full object-cover" /> : <Gift size={16} className="m-auto mt-3 text-primary-text/40" aria-hidden />}
                    <span className="absolute bottom-0 end-0 rounded-ss bg-primary-text/70 px-1 text-[10px] leading-4 text-white">{p.units}</span>
                  </li>
                ))}
                {(b.products ?? []).length > 6 && <li className="text-xs text-primary-text/55">+{(b.products ?? []).length - 6}</li>}
              </ul>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary-text/10 pt-3 text-sm text-primary-text/65">
              <span>{t('work.pitch.counts', { requests: num(b.counts.requests), units: num(b.units) })}</span>
              <span>{b.closesAt ? t('work.card.applyUntil', { d: date(b.closesAt) }) : t('work.card.notOpenedYet')}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={adminBatchPath(b._id)} className={adminButtonClasses({ variant: b.status === 'open' || b.status === 'closed' ? 'primary' : 'secondary' })}>
                {t(b.status === 'open' || b.status === 'closed' ? 'work.pitch.pick' : 'work.card.view')}
              </Link>
            </div>
          </SectionCard>
        ))}
      </div>

      <Dialog open={chooser} onClose={() => setChooser(false)} size="md" title={t('work.chooser.title')}>
        <div className="grid gap-3 sm:grid-cols-2">
          {([
            { to: ADMIN_PARTNER_CAMPAIGN_NEW_PATH, icon: Megaphone, key: 'campaign' },
            { to: ADMIN_PARTNER_PR_NEW_PATH, icon: Lightbulb, key: 'pitch' },
          ] as const).map((o) => (
            <Link key={o.key} to={o.to} onClick={() => setChooser(false)} className="flex flex-col gap-2 rounded-2xl border border-primary-text/10 p-4 transition hover:border-accent hover:bg-accent/5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent/10 text-accent"><o.icon size={20} aria-hidden /></span>
              <span className="text-base font-bold text-primary-text">{t(`work.chooser.${o.key}`)}</span>
              <span className="text-sm text-primary-text/65">{t(`work.chooser.${o.key}Help`)}</span>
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
