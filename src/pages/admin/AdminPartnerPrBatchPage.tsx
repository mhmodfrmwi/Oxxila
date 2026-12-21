// src/pages/admin/AdminPartnerPrBatchPage.tsx — one PR batch: state, distribution, latest requests, ideas review.
import { Check, Pencil, Send, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { batchAction, deleteBatch, getBatch, listBatches, sendBatchResults, type BatchAction } from '../../api/partnerWork.admin'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, PartnerLink, SectionCard } from '../../components/admin/partners/hub/kit'
import { BatchRequests } from '../../components/admin/partners/work/BatchRequests'
import { InviteDialog, SendResultsDialog } from '../../components/admin/partners/work/dialogs'
import { ageText, useDo, useWork } from '../../components/admin/partners/work/helpers'
import { BatchStatePill, ConfirmDialog, DatesStrip, PartnerCardPreview, StateStrip } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { ADMIN_PARTNER_CAMPAIGNS_PATH, adminBatchEditPath, adminBatchPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'

export function AdminPartnerPrBatchPage() {
  const { id = '' } = useParams()
  const { t, pick, date, num, lang } = useWork()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const { data: b, error, loading, reload } = useApi((signal) => getBatch(id, { signal }), [id])
  const { data: list } = useApi((signal) => listBatches({ signal }), [id])
  const [tick, setTick] = useState(0)
  const refresh = () => {
    reload()
    setTick((n) => n + 1)
  }
  const { busy, run } = useDo(refresh)
  const [confirm, setConfirm] = useState<'close' | 'finish' | 'delete' | null>(null)
  const [invite, setInvite] = useState(false)
  const [results, setResults] = useState(false)
  const canUpdate = can('partners', 'update')
  const canDelete = can('partners', 'delete')

  if (!b) {
    return (
      <div className="flex flex-col gap-5">
        {loading && <LoadingBlock />}
        {error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}
      </div>
    )
  }

  const act = (a: BatchAction, ok: string) => run(a, () => batchAction(b._id, a), t(ok))
  const totalUnits = b.products.reduce((s, p) => s + p.units, 0)
  const open = list?.open ?? null
  const otherOpen = open && open._id !== b._id ? open : null
  const reviewing = b.status === 'open' || b.status === 'closed' || b.status === 'sent'

  const strip = (() => {
    switch (b.status) {
      case 'draft':
        return <StateStrip tone="neutral" title={t('work.strip.draft')} text={t('work.batchStrip.draftText')} actions={canUpdate ? <AdminButton loading={busy === 'open'} onClick={() => void act('open', 'work.toast.opened')}>{t('work.card.open')}</AdminButton> : undefined} />
      case 'open':
        return (
          <StateStrip
            tone="success"
            title={t('work.strip.open')}
            text={t('work.batchStrip.openText', { n: b.counts.requests, d: date(b.closesAt) })}
            actions={canUpdate ? <AdminButton variant="secondary" onClick={() => setConfirm('close')}>{t('work.card.close')}</AdminButton> : undefined}
          />
        )
      case 'closed':
        return (
          <StateStrip
            tone="warning"
            title={t('work.strip.closed')}
            text={t('work.batchStrip.closedText', { n: b.counts.requests, d: date(b.resultAt) })}
            actions={
              canUpdate ? (
                <>
                  {!otherOpen && <AdminButton variant="secondary" loading={busy === 'reopen'} onClick={() => void act('reopen', 'work.toast.reopened')}>{t('work.card.reopen')}</AdminButton>}
                  <AdminButton onClick={() => setResults(true)}><Send size={15} aria-hidden /> {t('work.footer.review')}</AdminButton>
                </>
              ) : undefined
            }
          />
        )
      case 'sent':
        return (
          <StateStrip
            tone="accent"
            title={t('work.batchStrip.sent')}
            text={t('work.batchStrip.sentText', { d: date(b.shipAt) })}
            actions={canUpdate ? <AdminButton variant="secondary" onClick={() => setConfirm('finish')}>{t('work.strip.finish')}</AdminButton> : undefined}
          />
        )
      default:
        return <StateStrip tone="neutral" title={t('work.strip.done')} text={t('work.strip.doneText', { d: date(b.doneAt) })} />
    }
  })()

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={`${t('work.pitch.name')}: ${pick(b.titleAr, b.titleEn)}`}
        subtitle={pick(b.descAr, b.descEn) || undefined}
        crumbs={[{ label: t('work.campaigns.title'), to: ADMIN_PARTNER_CAMPAIGNS_PATH }]}
        actions={
          <>
            <Link to={ADMIN_PARTNER_CAMPAIGNS_PATH} className={adminButtonClasses({ variant: 'ghost' })}>{t('work.pitch.backToCampaigns')}</Link>
            {canUpdate && b.status !== 'done' && (
              <Link to={adminBatchEditPath(b._id)} className={adminButtonClasses({ variant: 'secondary' })}><Pencil size={15} aria-hidden /> {t('work.batches.edit')}</Link>
            )}
            {canUpdate && (b.status === 'open' || b.status === 'closed') && (
              <AdminButton variant="secondary" onClick={() => setInvite(true)}><UserPlus size={15} aria-hidden /> {t('work.actions.invite')}</AdminButton>
            )}
          </>
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <BatchStatePill status={b.status} />
        {canDelete && b.status === 'draft' && (
          <button type="button" className="ms-auto text-xs text-support-error hover:underline" onClick={() => setConfirm('delete')}>{t('work.actions.delete')}</button>
        )}
      </div>

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={t('work.pitch.stepsLabel')}>
        {(['open', 'pick', 'send', 'ship'] as const).map((k, i) => {
          const at = b.status === 'draft' ? -1 : b.status === 'open' ? 0 : b.status === 'closed' ? (b.counts.undecided > 0 ? 1 : 2) : b.status === 'sent' ? 3 : 4
          const state = i < at ? 'done' : i === at ? 'now' : 'next'
          return (
            <li
              key={k}
              aria-current={state === 'now' ? 'step' : undefined}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm ${state === 'now' ? 'border-accent bg-accent/10 font-bold text-accent' : state === 'done' ? 'border-support-success/30 bg-support-success/5 text-support-success' : 'border-primary-text/10 text-primary-text/50'}`}
            >
              <span className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${state === 'now' ? 'bg-accent text-white' : state === 'done' ? 'bg-support-success text-white' : 'bg-primary-text/10'}`}>
                {state === 'done' ? <Check size={13} aria-hidden /> : num(i + 1)}
              </span>
              {t(`work.pitch.step_${k}`)}
            </li>
          )
        })}
      </ol>

      {strip}
      {otherOpen && b.status !== 'open' && b.status !== 'draft' && (
        <p className="text-sm text-primary-text/70">
          {t('work.batchStrip.otherOpen', { n: otherOpen.number })}{' '}
          <Link to={adminBatchPath(otherOpen._id)} className="font-medium text-accent hover:underline">{t('work.batchStrip.goTo', { n: otherOpen.number })}</Link>
        </p>
      )}

      <DatesStrip
        items={[
          { label: t('work.dates.apply'), value: date(b.closesAt) },
          { label: t('work.dates.pick'), value: date(b.resultAt) },
          { label: t('work.dates.ship'), value: date(b.shipAt) },
          { label: t('work.dates.content'), value: t('work.dates.contentValue', { n: b.content?.deliverDays ?? 14 }) },
          { label: t('work.dates.finished'), value: t('work.dates.finishedValue') },
        ]}
      />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-5">
          <SectionCard title={t('work.batchPage.productsTitle')} subtitle={t('work.batchPage.productsHelp', { n: num(totalUnits) })}>
            <ul className="flex flex-col gap-3">
              {b.products.map((p) => {
                const used = p.accepted ?? 0
                const pct = p.units > 0 ? Math.min(100, Math.round((used / p.units) * 100)) : 0
                return (
                  <li key={p.product._id} className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium text-primary-text">{pick(p.product.nameAr, p.product.nameEn)}</span>
                      <span className="text-primary-text/65">
                        {t('work.batchPage.distributed', { used, units: p.units })}
                        {p.requested != null && ` · ${t('work.batchPage.requested', { n: p.requested })}`}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-primary-text/10" role="img" aria-label={`${pct}%`}>
                      <div className={used > p.units ? 'h-full bg-support-error' : 'h-full bg-accent'} style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          </SectionCard>

          {b.status === 'open' && (
            <SectionCard title={t('work.batchPage.latestTitle', { n: b.counts.requests, units: num(totalUnits) })} actions={<a href="#ideas" className="text-sm text-accent hover:underline">{t('work.batchPage.allRequests', { n: b.counts.requests })}</a>}>
              {(b.latest ?? []).length === 0 ? (
                <p className="text-sm text-primary-text/55">{t('work.batchPage.noLatest')}</p>
              ) : (
                <ul className="flex flex-col divide-y divide-primary-text/[0.08]">
                  {(b.latest ?? []).map((r) => (
                    <li key={r._id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-primary-text">“{r.hook}”</p>
                        <p className="text-xs text-primary-text/55"><PartnerLink id={r.partner._id} name={r.partner.name} className="text-xs font-normal" /> · {pick(r.product.nameAr, r.product.nameEn)}</p>
                      </div>
                      <span className="text-xs text-primary-text/50">{ageText(r.createdAt, lang)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          )}

          {reviewing && (
            <section id="ideas">
              <SectionCard
                title={t('work.batchPage.ideasTitle')}
                subtitle={t('work.batchPage.ideasHelp')}
                actions={
                  <div className="flex flex-wrap gap-2 text-sm">
                    <span className="rounded-full bg-support-success/10 px-3 py-1 text-support-success">{t('work.requests.decision_accepted')} {b.counts.accepted}</span>
                    <span className="rounded-full bg-support-warning/10 px-3 py-1 text-support-warning">{t('work.requests.decision_next')} {b.counts.next}</span>
                    <span className="rounded-full bg-support-error/10 px-3 py-1 text-support-error">{t('work.requests.decision_declined')} {b.counts.declined}</span>
                    <span className="rounded-full bg-primary-text/[0.07] px-3 py-1 text-primary-text/70">{t('work.entries.undecided')} {b.counts.undecided}</span>
                  </div>
                }
              >
                {(b.status === 'open' || b.status === 'closed') && (
                  <p className="rounded-xl bg-accent/10 px-3 py-2 text-sm font-medium text-accent">
                    {t('work.pitch.leftToPick', { n: num(Math.max(0, totalUnits - b.counts.accepted)), total: num(totalUnits) })}
                  </p>
                )}
                <BatchRequests batch={b} tick={tick} onChanged={reload} />
                {(b.status === 'open' || b.status === 'closed') && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-text/10 pt-4">
                    <div className="text-sm">
                      <p className="font-medium text-primary-text">{t('work.batchPage.distributedTotal', { used: b.counts.accepted, total: num(totalUnits) })}</p>
                      <p className="text-xs text-primary-text/55">{t('work.batchPage.sendNote')}</p>
                    </div>
                    {canUpdate && (
                      <AdminButton disabled={b.status !== 'closed'} onClick={() => setResults(true)} title={b.status !== 'closed' ? t('work.batchPage.closeFirst') : undefined}>
                        <Send size={15} aria-hidden /> {t('work.footer.review')}
                      </AdminButton>
                    )}
                  </div>
                )}
              </SectionCard>
            </section>
          )}
        </div>
        {b.preview && (
          <SectionCard title={t('work.preview.partnerSees')}>
            <PartnerCardPreview card={b.preview} />
          </SectionCard>
        )}
      </div>

      <InviteDialog open={invite} kind="batch" id={b._id} batchProducts={b.products.map((p) => p.product)} onClose={() => setInvite(false)} onDone={refresh} />
      <SendResultsDialog open={results} kind="batch" send={(dry) => sendBatchResults(b._id, dry)} onClose={() => setResults(false)} onDone={refresh} />
      <ConfirmDialog
        open={confirm !== null}
        danger={confirm === 'delete'}
        title={t(`work.batchConfirm.${confirm ?? 'close'}.title`, { n: b.number })}
        lines={[t(`work.batchConfirm.${confirm ?? 'close'}.text`)]}
        confirmLabel={t(`work.batchConfirm.${confirm ?? 'close'}.yes`)}
        cancelLabel={t('work.confirm.no')}
        busy={busy !== null}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          const k = confirm
          if (!k) return
          if (k === 'delete') void run('delete', () => deleteBatch(b._id), t('work.toast.deleted')).then((ok) => ok && navigate(ADMIN_PARTNER_CAMPAIGNS_PATH))
          else void act(k, k === 'close' ? 'work.toast.closed' : 'work.toast.finished').then(() => setConfirm(null))
        }}
      />
    </div>
  )
}
