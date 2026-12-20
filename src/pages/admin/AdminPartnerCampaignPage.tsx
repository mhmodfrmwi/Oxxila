// src/pages/admin/AdminPartnerCampaignPage.tsx — one campaign: state, applicants, results.
import { Copy, Pencil, Send, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { campaignAction, cloneCampaign, deleteCampaign, getCampaign, sendCampaignResults, type CampaignAction } from '../../api/partnerWork.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { CampaignEntries } from '../../components/admin/partners/work/CampaignEntries'
import { InviteDialog, SendResultsDialog } from '../../components/admin/partners/work/dialogs'
import { useDo, useWork } from '../../components/admin/partners/work/helpers'
import { CampaignStatePill, ConfirmDialog, DatesStrip, PartnerCardPreview, StateStrip } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { ADMIN_PARTNER_CAMPAIGNS_PATH, adminCampaignEditPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { CampaignFull } from '../../types/partnerWorkAdmin'

export function AdminPartnerCampaignPage() {
  const { id = '' } = useParams()
  const { t, pick, money, date, num } = useWork()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const { data: c, error, loading, reload } = useApi((signal) => getCampaign(id, { signal }), [id])
  const [tick, setTick] = useState(0)
  const refresh = () => {
    reload()
    setTick((n) => n + 1)
  }
  const { busy, run } = useDo(refresh)
  const [confirm, setConfirm] = useState<'close' | 'cancel' | 'delete' | 'finish' | null>(null)
  const [invite, setInvite] = useState(false)
  const [results, setResults] = useState(false)
  const canUpdate = can('partners', 'update')
  const canDelete = can('partners', 'delete')
  const canCreate = can('partners', 'create')

  if (!c) {
    return (
      <div className="flex flex-col gap-5">
        {loading && <LoadingBlock />}
        {error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}
      </div>
    )
  }

  const act = (a: CampaignAction, ok: string) => run(a, () => campaignAction(c._id, a), t(ok))
  const boost = c.kind === 'boost'
  const bundle = (c.reward?.bundle ?? []).map((b) => (typeof b.product === 'string' ? { name: b.product, qty: b.qty } : { name: pick(b.product.nameAr, b.product.nameEn), qty: b.qty }))
  const rewardText = [c.reward?.cash ? money(c.reward.cash) : '', ...bundle.map((b) => `${b.qty > 1 ? `${b.qty} × ` : ''}${b.name}`)].filter(Boolean).join(' + ')
  const accepted = c.counts.accepted
  const choosing = c.status === 'open' || c.status === 'closed'

  async function doClone() {
    await run('clone', async () => {
      const r = await cloneCampaign(c!._id)
      if (r.data?._id) navigate(adminCampaignEditPath(r.data._id))
    })
  }

  function strip(c: CampaignFull) {
    const placesTxt = c.places ?? 0
    switch (c.status) {
      case 'draft':
        return <StateStrip tone="neutral" title={t('work.strip.draft')} text={t('work.strip.draftText')} actions={canUpdate ? <AdminButton loading={busy === 'open'} onClick={() => void act('open', 'work.toast.opened')}>{t(boost ? 'work.card.startBoost' : 'work.card.open')}</AdminButton> : undefined} />
      case 'open':
        return <StateStrip tone="success" title={t('work.strip.open')} text={t('work.strip.openText', { n: c.counts.applied, places: placesTxt, d: date(c.applyUntil) })} actions={canUpdate ? <AdminButton variant="secondary" onClick={() => setConfirm('close')}>{t('work.card.close')}</AdminButton> : undefined} />
      case 'closed':
        return <StateStrip tone="warning" title={t('work.strip.closed')} text={t('work.strip.closedText', { n: c.counts.applied })} actions={canUpdate ? <AdminButton variant="secondary" loading={busy === 'reopen'} onClick={() => void act('reopen', 'work.toast.reopened')}>{t('work.card.reopen')}</AdminButton> : undefined} />
      case 'running':
        return (
          <StateStrip
            tone="accent"
            title={t(boost ? 'work.strip.boostRunning' : 'work.strip.running')}
            text={boost ? t('work.strip.boostRunningText', { d: date(c.endsAt) }) : t('work.strip.runningText', { n: accepted })}
            actions={canUpdate ? <AdminButton variant="secondary" onClick={() => setConfirm('finish')}>{t('work.strip.finish')}</AdminButton> : undefined}
          />
        )
      case 'done':
        return <StateStrip tone="neutral" title={t('work.strip.done')} text={t('work.strip.doneText', { d: date(c.doneAt) })} />
      default:
        return <StateStrip tone="neutral" title={t('work.strip.cancelled')} text={t('work.strip.cancelledText')} />
    }
  }

  const dates = boost
    ? [
        { label: t('work.dates.startsAt'), value: date(c.startsAt) },
        { label: t('work.dates.endsAt'), value: date(c.endsAt) },
      ]
    : [
        { label: t('work.dates.apply'), value: date(c.applyUntil) },
        { label: t('work.dates.result'), value: date(c.resultAt) },
        ...(bundle.length ? [{ label: t('work.dates.ship'), value: date(c.shipAt) }] : []),
        ...(c.kind === 'content' ? [{ label: t('work.dates.content'), value: t('work.dates.contentValue', { n: c.content?.deliverDays ?? 14 }) }] : []),
        ...(c.kind === 'sales' && c.sales ? [{ label: t('work.dates.salesWindow'), value: t('work.dates.salesWindowValue', { n: c.sales.days }) }] : []),
        { label: t('work.dates.reward'), value: t(c.kind === 'content' ? 'work.dates.rewardContent' : 'work.dates.rewardSales') },
      ]

  const summary = boost
    ? t('work.summary.boost', { n: c.boost?.extraRate ?? 0 })
    : c.kind === 'content'
      ? t('work.summary.content', { places: c.places ?? 0, types: (c.content?.types ?? []).map((x) => t(`work.contentType.${x}`)).join(' + '), tag: c.content?.tag ?? '@oxxila.pharma', reward: rewardText || '—' })
      : t(`work.summary.sales_${c.sales?.metric ?? 'orders'}`, { places: c.places ?? 0, target: num(c.sales?.target ?? 0), days: c.sales?.days ?? 0, reward: rewardText || '—' })

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={pick(c.titleAr, c.titleEn)}
        subtitle={summary}
        actions={
          <>
            <Link to={ADMIN_PARTNER_CAMPAIGNS_PATH} className={adminButtonClasses({ variant: 'ghost' })}>{t('work.back.campaigns')}</Link>
            {canCreate && <AdminButton variant="secondary" loading={busy === 'clone'} onClick={() => void doClone()}><Copy size={15} aria-hidden /> {t('work.actions.clone')}</AdminButton>}
            {canUpdate && ['draft', 'open', 'closed'].includes(c.status) && (
              <Link to={adminCampaignEditPath(c._id)} className={adminButtonClasses({ variant: 'secondary' })}><Pencil size={15} aria-hidden /> {t('work.actions.edit')}</Link>
            )}
            {canUpdate && !boost && ['open', 'closed', 'running'].includes(c.status) && (
              <AdminButton variant="secondary" onClick={() => setInvite(true)}><UserPlus size={15} aria-hidden /> {t('work.actions.invite')}</AdminButton>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <CampaignStatePill status={c.status} />
        <span className="text-sm text-primary-text/60">{t(`work.kind.${c.kind}`)}</span>
        {canUpdate && ['draft', 'open', 'closed'].includes(c.status) && c.status !== 'draft' && (
          <button type="button" className="ms-auto text-xs text-support-error hover:underline" onClick={() => setConfirm('cancel')}>{t('work.actions.cancel')}</button>
        )}
        {canDelete && c.status === 'draft' && (
          <button type="button" className="ms-auto text-xs text-support-error hover:underline" onClick={() => setConfirm('delete')}>{t('work.actions.delete')}</button>
        )}
      </div>

      {strip(c)}
      <DatesStrip items={dates} />

      {boost && (
        <SectionCard title={t('work.boost.title')}>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-primary-text/50">{t('work.boost.products')}</p>
              <p className="mt-0.5 text-sm text-primary-text">{(c.boost?.products ?? []).map((p) => (typeof p === 'string' ? p : pick(p.nameAr, p.nameEn))).join('، ') || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-primary-text/50">{t('work.form.extraRate')}</p>
              <p className="mt-0.5 text-sm text-primary-text">+{c.boost?.extraRate ?? 0}%</p>
            </div>
            {c.boost?.used !== undefined && (
              <div>
                <p className="text-xs text-primary-text/50">{t('work.boost.used')}</p>
                <p className="mt-0.5 text-sm text-primary-text">
                  {money(c.boost.used)}
                  {c.boost.budget != null ? ` / ${money(c.boost.budget)}` : ` (${t('work.card.noBudget')})`}
                </p>
              </div>
            )}
          </div>
        </SectionCard>
      )}

      {!boost && (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <SectionCard
            title={t('work.entries.title')}
            subtitle={choosing ? t('work.entries.hint') : undefined}
            actions={
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="rounded-full bg-support-success/10 px-3 py-1 text-support-success">{t('work.entries.accepted')} {c.counts.accepted}</span>
                <span className="rounded-full bg-support-error/10 px-3 py-1 text-support-error">{t('work.entries.declined')} {c.counts.declined}</span>
                <span className="rounded-full bg-primary-text/[0.07] px-3 py-1 text-primary-text/70">{t('work.entries.undecided')} {c.counts.undecided}</span>
              </div>
            }
          >
            <CampaignEntries campaign={c} tick={tick} onChanged={reload} />
            {choosing && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-text/10 pt-4">
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-primary-text">
                    {t('work.footer.chosen', { n: accepted, places: c.places ?? 0 })}
                    {c.cost?.chosen != null && ` · ${money(c.cost.chosen)}`}
                    {c.cost && c.cost.bundleUnits > 0 && ` · ${t('work.footer.units', { n: c.cost.bundleUnits })}`}
                  </p>
                  <p className="text-xs text-primary-text/55">{t(c.kind === 'content' ? 'work.footer.noteContent' : 'work.footer.noteSales')}</p>
                  {c.cost?.max != null && <p className="text-xs text-primary-text/55">{t('work.footer.max', { v: money(c.cost.max) })}</p>}
                </div>
                {canUpdate && (
                  <AdminButton onClick={() => setResults(true)}><Send size={15} aria-hidden /> {t('work.footer.review')}</AdminButton>
                )}
              </div>
            )}
          </SectionCard>
          {c.preview && (
            <SectionCard title={t('work.preview.partnerSees')}>
              <PartnerCardPreview card={c.preview} />
            </SectionCard>
          )}
        </div>
      )}

      <InviteDialog open={invite} kind="campaign" id={c._id} onClose={() => setInvite(false)} onDone={refresh} />
      <SendResultsDialog open={results} kind="campaign" send={(dry) => sendCampaignResults(c._id, dry)} onClose={() => setResults(false)} onDone={refresh} />
      <ConfirmDialog
        open={confirm !== null}
        danger={confirm === 'cancel' || confirm === 'delete'}
        title={t(`work.confirm.${confirm ?? 'close'}.title`)}
        lines={[t(`work.confirm.${confirm ?? 'close'}.text`)]}
        confirmLabel={t(`work.confirm.${confirm ?? 'close'}.yes`)}
        cancelLabel={t('work.confirm.no')}
        busy={busy !== null}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          const k = confirm
          if (!k) return
          const done = () => setConfirm(null)
          if (k === 'delete') void run('delete', () => deleteCampaign(c._id), t('work.toast.deleted')).then((ok) => ok && navigate(ADMIN_PARTNER_CAMPAIGNS_PATH))
          else void act(k, k === 'close' ? 'work.toast.closed' : k === 'cancel' ? 'work.toast.cancelled' : 'work.toast.finished').then(done)
        }}
      />
    </div>
  )
}
