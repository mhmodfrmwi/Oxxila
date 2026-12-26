// src/pages/admin/AdminPartnerCampaignPage.tsx — one campaign: state, applicants, results.
import { Ban, Copy, Flag, Lock, LockOpen, MessageSquareWarning, PackageCheck, Pencil, Send, Trash2, Undo2, UserPlus, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { campaignAction, cloneCampaign, deleteCampaign, getCampaign, returnCampaign, sendCampaignResults, setCampaignBudget, type CampaignAction } from '../../api/partnerWork.admin'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { Crumbs, ErrorBlock, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { BudgetDialog, ReturnDialog, type BudgetField } from '../../components/admin/partners/work/approval'
import { nextStep, tasksOf } from '../../components/admin/partners/work/campaignProgress'
import { CampaignNumbers, CampaignPath, CampaignThumb, FoldCard, MoreMenu, type MoreAction } from '../../components/admin/partners/work/CampaignTop'
import { CampaignEntries } from '../../components/admin/partners/work/CampaignEntries'
import { CampaignPeople } from '../../components/admin/partners/work/CampaignPeople'
import { InviteDialog, SendResultsDialog } from '../../components/admin/partners/work/dialogs'
import { useDo, useWork } from '../../components/admin/partners/work/helpers'
import { CampaignStatePill, ConfirmDialog, PartnerCardPreview, ProductThumb } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { ADMIN_PARTNER_CAMPAIGNS_PATH, adminCampaignEditPath, adminDeliveriesPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'

export function AdminPartnerCampaignPage() {
  const { id = '' } = useParams()
  const { t, pick, money, date, num } = useWork()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const { data, error, loading, reload } = useApi((signal) => getCampaign(id, { signal }), [id])
  const [tick, setTick] = useState(0)
  const refresh = () => {
    reload()
    setTick((n) => n + 1)
  }
  const { busy, run } = useDo(refresh)
  const [now] = useState(() => Date.now())
  const [confirm, setConfirm] = useState<'close' | 'cancel' | 'delete' | 'finish' | null>(null)
  const [invite, setInvite] = useState(false)
  const [results, setResults] = useState(false)
  const [dialog, setDialog] = useState<'budget' | 'return' | null>(null)
  const canUpdate = can('partners', 'update')
  const canApprove = can('partnerPayouts', 'update')
  const canDelete = can('partners', 'delete')
  const canCreate = can('partners', 'create')

  // Moving from one campaign to another keeps the old data until the new one lands; never show it.
  const c = data?._id === id ? data : null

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
  // Opening it only sets it to open by itself at its time.
  const later = !boost && Boolean(c.openAt) && new Date(c.openAt!).getTime() > now
  const bundle = (c.reward?.bundle ?? []).map((b) => (typeof b.product === 'string' ? { name: b.product, qty: b.qty } : { name: pick(b.product.nameAr, b.product.nameEn), qty: b.qty }))
  const rewardText = [c.reward?.cash ? money(c.reward.cash) : '', ...bundle.map((b) => `${b.qty > 1 ? `${b.qty} × ` : ''}${b.name}`)].filter(Boolean).join(' + ')
  const accepted = c.counts.accepted
  const choosing = c.status === 'open' || c.status === 'closed'
  const worked = ['running', 'done', 'cancelled'].includes(c.status)
  const editable = canUpdate && ['draft', 'open', 'closed'].includes(c.status)

  async function doClone() {
    await run('clone', async () => {
      const r = await cloneCampaign(c!._id)
      if (r.data?._id) navigate(adminCampaignEditPath(r.data._id))
    })
  }

  const tasks = tasksOf(c)
  const next = nextStep(c)
  const toPartners = () => document.getElementById('campaign-partners')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const deliveries = <Link to={adminDeliveriesPath('campaign', c._id)} className={adminButtonClasses({})}>{t(next === 'review' ? 'work.next.toReview' : 'work.next.toDeliveries')}</Link>
  const canContent = can('partnerContent', 'read')
  const nextTitle = t(`work.next.${next}`, { n: num(next === 'choose' ? c.counts.undecided : next === 'review' ? tasks.review : next === 'late' ? tasks.late : next === 'shipping' ? tasks.total - tasks.received : tasks.total - tasks.done) })
  const nextText = (() => {
    switch (next) {
      case 'waitApply': return c.status === 'open' ? t('work.next.closesOn', { d: date(c.applyUntil) }) : t('work.next.closedText')
      case 'choose': return t('work.next.chooseText', { n: num(accepted), places: num(c.places ?? 0) })
      case 'send': return t('work.next.sendText', { n: num(accepted), places: num(c.places ?? 0) })
      case 'delivering': return tasks.nextBy ? t('work.next.nearest', { d: date(tasks.nextBy) }) : t('work.next.deliveringText')
      case 'boostRunning': return t('work.strip.boostRunningText', { d: date(c.endsAt) })
      case 'scheduled': return t('work.next.scheduledText', { d: date(c.openAt, true) })
      case 'open': return later ? t('work.next.openLaterText', { d: date(c.openAt, true) }) : t('work.next.openText')
      case 'approval': return canApprove && later ? t('work.next.approvalLaterText', { d: date(c.openAt, true) }) : t(canApprove ? 'work.next.approvalText' : 'work.next.approvalWait')
      case 'done': return t('work.strip.doneText', { d: date(c.doneAt) })
      default: return t(`work.next.${next}Text`)
    }
  })()
  const nextAction = (() => {
    if ((next === 'review' || next === 'late' || next === 'shipping' || next === 'delivering') && canContent) return deliveries
    if (next === 'choose') return <AdminButton onClick={toPartners}>{t('work.card.pick')}</AdminButton>
    if (!canUpdate) return null
    switch (next) {
      case 'finishDates': return <Link to={adminCampaignEditPath(c._id)} className={adminButtonClasses({})}>{t('work.next.toDates')}</Link>
      case 'open':
      case 'startBoost': return <AdminButton loading={busy === 'open'} onClick={() => void act('open', !canApprove ? 'work.toast.asked' : later ? 'work.toast.scheduled' : 'work.toast.opened')}>{t(!canApprove ? 'work.approval.ask' : boost ? 'work.card.startBoost' : later ? 'work.form.schedule' : 'work.card.open')}</AdminButton>
      case 'scheduled': return (
        <>
          {canApprove && <AdminButton loading={busy === 'open'} onClick={() => void act('open', 'work.toast.opened')}>{t('work.next.openNow')}</AdminButton>}
          <AdminButton variant="secondary" loading={busy === 'return'} onClick={() => void run('return', () => returnCampaign(c._id, ''), t('work.toast.tookBack'))}><Undo2 size={15} aria-hidden /> {t('work.approval.takeBack')}</AdminButton>
        </>
      )
      case 'approval': return canApprove ? (
        <>
          <AdminButton loading={busy === 'open'} onClick={() => void act('open', later ? 'work.toast.scheduled' : 'work.toast.opened')}>{t('work.approval.approve')}</AdminButton>
          <AdminButton variant="secondary" onClick={() => setDialog('return')}>{t('work.approval.return')}</AdminButton>
        </>
      ) : <AdminButton variant="secondary" loading={busy === 'return'} onClick={() => void run('return', () => returnCampaign(c._id, ''), t('work.toast.tookBack'))}><Undo2 size={15} aria-hidden /> {t('work.approval.takeBack')}</AdminButton>
      case 'waitApply': return <AdminButton onClick={() => setInvite(true)}><UserPlus size={15} aria-hidden /> {t('work.actions.invite')}</AdminButton>
      case 'send': return <AdminButton onClick={() => setResults(true)}><Send size={15} aria-hidden /> {t('work.footer.review')}</AdminButton>
      case 'allDone':
      case 'nobody': return <AdminButton onClick={() => setConfirm('finish')}>{t('work.strip.finish')}</AdminButton>
      default: return null
    }
  })()
  // Everything that is not the next step lives in one menu.
  const more: MoreAction[] = [
    ...(canApprove && !['done', 'cancelled'].includes(c.status) ? [{ key: 'budget', label: t('work.budget.edit'), icon: Wallet, run: () => setDialog('budget') }] : []),
    ...(canUpdate && c.status === 'open' ? [{ key: 'close', label: t('work.card.close'), icon: Lock, run: () => setConfirm('close') }] : []),
    ...(canUpdate && c.status === 'closed' ? [{ key: 'reopen', label: t('work.card.reopen'), icon: LockOpen, run: () => void act('reopen', 'work.toast.reopened') }] : []),
    ...(canUpdate && c.status === 'running' && next !== 'allDone' && next !== 'nobody' ? [{ key: 'finish', label: t('work.strip.finish'), icon: Flag, run: () => setConfirm('finish') }] : []),
    ...(canCreate ? [{ key: 'clone', label: t('work.actions.clone'), icon: Copy, run: () => void doClone() }] : []),
    ...(canUpdate && (choosing || c.status === 'review' || c.status === 'scheduled') ? [{ key: 'cancel', label: t('work.actions.cancel'), icon: Ban, danger: true, run: () => setConfirm('cancel') }] : []),
    ...(canDelete && c.status === 'draft' ? [{ key: 'delete', label: t('work.actions.delete'), icon: Trash2, danger: true, run: () => setConfirm('delete') }] : []),
  ]

  const budgetFields: BudgetField[] = boost
    ? [{ key: 'cash', value: c.boost?.budget ?? null, help: t('work.budget.usedBoost', { v: money(c.boost?.used ?? 0) }) }]
    : [
        { key: 'cash', value: c.budget?.cash ?? null, help: t('work.budget.maxCash', { v: money(c.cost?.max ?? 0) }) },
        ...(bundle.length ? [{ key: 'units' as const, value: c.budget?.units ?? null, help: t('work.budget.maxUnits', { n: num((c.places ?? 0) * bundle.reduce((n, b) => n + b.qty, 0)) }) }] : []),
      ]

  const summary = boost
    ? t('work.summary.boost', { n: c.boost?.extraRate ?? 0 })
    : c.kind === 'content'
      ? t('work.summary.content', { places: c.places ?? 0, types: (c.content?.types ?? []).map((x) => t(`work.contentType.${x}`)).join(' + '), tag: c.content?.tag ?? '@oxxila.pharma', reward: rewardText || '—' })
      : t(`work.summary.sales_${c.sales?.metric ?? 'orders'}`, { places: c.places ?? 0, target: num(c.sales?.target ?? 0), days: c.sales?.days ?? 0, reward: rewardText || '—' })

  return (
    <div className="pa flex flex-col gap-5">
      <header className="flex flex-col gap-3">
        <Crumbs title={pick(c.titleAr, c.titleEn)} crumbs={[{ label: t('work.back.campaigns'), to: ADMIN_PARTNER_CAMPAIGNS_PATH }]} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <CampaignThumb c={c} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h1 className="text-xl font-bold leading-snug text-primary-text sm:text-2xl">{pick(c.titleAr, c.titleEn)}</h1>
                <CampaignStatePill status={c.status} />
              </div>
              <p className="mt-1 text-sm text-primary-text/70">{summary}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 max-sm:[&>a]:flex-1 max-sm:[&>button]:flex-1">
            {canContent && c.kind === 'content' && ['running', 'done'].includes(c.status) && nextAction !== deliveries ? <Link to={adminDeliveriesPath('campaign', c._id)} className={adminButtonClasses({ variant: 'secondary' })}><PackageCheck size={15} aria-hidden /> {t('work.actions.deliveries')}</Link> : null}
            {editable && <Link to={adminCampaignEditPath(c._id)} className={adminButtonClasses({ variant: 'secondary' })}><Pencil size={15} aria-hidden /> {t('work.actions.edit')}</Link>}
            {canUpdate && !boost && ['open', 'closed', 'running'].includes(c.status) && next !== 'waitApply' && (
              <AdminButton variant="secondary" onClick={() => setInvite(true)}><UserPlus size={15} aria-hidden /> {t('work.actions.invite')}</AdminButton>
            )}
            <MoreMenu items={more} />
          </div>
        </div>
      </header>

      {c.status === 'draft' && c.approval?.state === 'returned' && (
        <p className="flex items-start gap-2.5 rounded-2xl border border-support-warning/35 bg-support-warning/[0.08] px-4 py-3 text-sm text-primary-text">
          <MessageSquareWarning size={17} aria-hidden className="mt-0.5 shrink-0 text-support-warning" />
          <span><b className="font-semibold">{t('work.approval.returned')}</b>{c.approval.note ? ` ${c.approval.note}` : ''}</span>
        </p>
      )}
      <CampaignPath c={c} title={nextTitle} text={nextText} actions={nextAction} />
      <CampaignNumbers c={c} />

      {boost && (
        <SectionCard title={t('work.boost.products')}>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {(c.boost?.products ?? []).map((p) => (typeof p === 'string' ? null : (
              <li key={p._id} className="flex min-w-0 items-center gap-3 rounded-xl border border-primary-text/10 p-2.5">
                <ProductThumb src={p.image} />
                <span className="min-w-0 text-sm text-primary-text">{pick(p.nameAr, p.nameEn)}</span>
              </li>
            )))}
          </ul>
        </SectionCard>
      )}

      {worked && <CampaignPeople c={c} tick={tick} />}

      {!boost && (
        <div id="campaign-partners" className="flex scroll-mt-28 flex-col gap-5">
          {choosing && <SectionCard
            title={t('work.entries.title')}
            subtitle={t('work.entries.hint')}
            actions={c.counts.applied > 0 ? (
              <div className="flex flex-wrap gap-2">
                <Pill tone="success">{t('work.entries.accepted')} {num(c.counts.accepted)}</Pill>
                <Pill tone="danger">{t('work.entries.declined')} {num(c.counts.declined)}</Pill>
                <Pill>{t('work.entries.undecided')} {num(c.counts.undecided)}</Pill>
              </div>
            ) : undefined}
          >
            <CampaignEntries campaign={c} tick={tick} onChanged={reload} />
            {c.counts.applied > 0 && (
              <div className="flex flex-col gap-3 border-t border-primary-text/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-primary-text">
                    {t('work.footer.chosen', { n: accepted, places: c.places ?? 0 })}
                    {c.cost?.chosen != null && ` · ${money(c.cost.chosen)}`}
                    {c.cost && c.cost.bundleUnits > 0 && ` · ${t('work.footer.units', { n: c.cost.bundleUnits })}`}
                  </p>
                  <p className="text-xs text-primary-text/55">{t(c.kind === 'content' ? 'work.footer.noteContent' : 'work.footer.noteSales')}</p>
                  {c.cost?.max != null && <p className="text-xs text-primary-text/55">{t('work.footer.max', { v: money(c.cost.max) })}</p>}
                </div>
                {canUpdate && next !== 'send' && (
                  <AdminButton variant="secondary" className="shrink-0" onClick={() => setResults(true)}><Send size={15} aria-hidden /> {t('work.footer.review')}</AdminButton>
                )}
              </div>
            )}
          </SectionCard>}
          {worked && (
            <FoldCard title={t('work.people.table')}>
              <CampaignEntries campaign={c} tick={tick} onChanged={refresh} />
            </FoldCard>
          )}
          {c.preview && (
            <FoldCard title={t('work.preview.partnerSees')}>
              <PartnerCardPreview card={c.preview} className="max-w-sm" />
            </FoldCard>
          )}
        </div>
      )}

      {dialog === 'budget' && (
        <BudgetDialog
          name={pick(c.titleAr, c.titleEn)}
          fields={budgetFields}
          busy={busy === 'budget'}
          onClose={() => setDialog(null)}
          onSave={(v) => void run('budget', () => setCampaignBudget(c._id, { cash: v.cash ?? null, units: v.units ?? null }), t('work.toast.saved')).then((ok) => ok && setDialog(null))}
        />
      )}
      {dialog === 'return' && (
        <ReturnDialog name={pick(c.titleAr, c.titleEn)} busy={busy === 'return'} onClose={() => setDialog(null)} onSend={(note) => void run('return', () => returnCampaign(c._id, note), t('work.toast.returned')).then((ok) => ok && setDialog(null))} />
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
