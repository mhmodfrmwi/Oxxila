// Campaign form (content / sales / boost) with the live partner card beside it.
import { Eye, Lock, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getLevels } from '../../../../api/partnerAdmin'
import { campaignAction, createCampaign, updateCampaign } from '../../../../api/partnerWork.admin'
import { ADMIN_PARTNER_CAMPAIGNS_PATH, adminCampaignPath } from '../../../../config/routes'
import { useToast } from '../../../../context/ToastContext'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import { cn } from '../../../../lib/cn'
import type { Audience, CampaignCard, CampaignFull, CampaignKind, CampaignPayload, ContentType } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../../ui/AdminField'
import { Dialog } from '../../ui/Dialog'
import { Select } from '../../ui/Select'
import { adminInputClass } from '../../ui/adminInputStyles'
import { SectionCard, Segmented } from '../hub/kit'
import { emptyForm, fromCampaign, type Form } from './campaignFormModel'
import { BilingualList, DateField } from './formFields'
import { fromLocalInput, textArea, useWork } from './helpers'
import { PartnerPicker, ProductPicker } from './pickers'
import { SaveBar } from './SaveBar'
import { PartnerCardPreview, ProductThumb, StockLine } from './shared'
import { NoBudgetNote } from './NoBudgetNote'
import { CoverField } from './CoverField'

export function CampaignForm({ campaign, initial }: { campaign: CampaignFull | null; initial?: Form }) {
  const { t, pick, money, err } = useWork()
  const toast = useToast()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const canPayouts = can('partnerPayouts', 'read')
  const canApprove = can('partnerPayouts', 'update')
  const status = campaign?.status
  const locked = !!status && status !== 'draft' // open/closed: text, dates, places, audience only
  const [f, setF] = useState<Form>(() => (campaign ? fromCampaign(campaign) : initial ?? emptyForm()))
  const [tried, setTried] = useState(false)
  const [needsFix, setNeedsFix] = useState(false)
  const [preview, setPreview] = useState(false)
  const fields = useRef<HTMLDivElement>(null)
  const [start] = useState(() => JSON.stringify(f))
  const dirty = JSON.stringify(f) !== start
  const [busy, setBusy] = useState<'draft' | 'open' | 'save' | null>(null)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }))
  const boost = f.kind === 'boost'
  const [tiers, setTiers] = useState<{ key: string; nameAr: string; nameEn: string }[]>([])
  useEffect(() => {
    if (f.audience !== 'minTier' || tiers.length > 0) return
    getLevels()
      .then((r) => setTiers(r.data?.tiers ?? []))
      .catch(() => undefined)
  }, [f.audience, tiers.length])

  const places = Number(f.places)
  const cash = Number(f.cash) || 0

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    const nm = (v: string) => v.trim().length >= 2 && v.trim().length <= 80
    if (!nm(f.titleAr)) e.titleAr = t('work.form.errTitle')
    if (!nm(f.titleEn)) e.titleEn = t('work.form.errTitle')
    if (f.kind === 'content') {
      if (f.types.length === 0) e.types = t('work.form.errTypes')
      const c = Number(f.count)
      if (!Number.isInteger(c) || c < 1 || c > 10) e.count = t('work.form.errCount')
    }
    if (f.kind === 'sales') {
      if (!(Number(f.target) > 0)) e.target = t('work.form.errTarget')
      if (!(Number(f.days) >= 1)) e.days = t('work.form.errDays')
    }
    if (boost) {
      if (f.boostProducts.length < 1 || f.boostProducts.length > 10) e.boostProducts = t('work.form.errBoostProducts')
      const r = Number(f.extraRate)
      if (!(r >= 1 && r <= 30)) e.extraRate = t('work.form.errExtraRate')
      if (f.budget !== '' && !(Number(f.budget) > 0)) e.budget = t('work.form.errBudget')
      if (!f.startsAt || !f.endsAt) e.dates = t('work.form.errBoostDates')
      else if (new Date(f.endsAt) <= new Date(f.startsAt)) e.dates = t('work.form.errDatesOrder')
    } else {
      if (!Number.isInteger(places) || places < 1 || places > 500) e.places = t('work.form.errPlaces')
      if (campaign && places < campaign.counts.accepted) e.places = t('work.form.errPlacesBelow', { n: campaign.counts.accepted })
      if (f.withBundle) {
        if (f.bundle.length === 0) e.bundle = t('work.form.errBundle')
        if (f.bundle.some((b) => !(Number(b.qty) >= 1))) e.bundle = t('work.form.errBundleQty')
      }
      if (f.cash !== '' && !(Number(f.cash) >= 0)) e.cash = t('work.form.errCash')
      if (!f.withBundle && !(cash > 0) && canPayouts) e.cash = t('work.form.errNoReward')
      if (canApprove && !locked) {
        const units = f.withBundle ? f.bundle.reduce((n, b) => n + (Number(b.qty) || 0), 0) * (places || 0) : 0
        const over = (limit: string, need: number) => limit !== '' && need > Number(limit)
        if (over(f.budgetCash, places * cash)) e.budgetCash = t('work.form.errOverBudget')
        if (over(f.budgetUnits, units)) e.budgetUnits = t('work.form.errOverBudget')
      }
      if (f.openAt && f.applyUntil && new Date(f.openAt) >= new Date(f.applyUntil)) e.openAt = t('work.form.errOpenAfter')
      if (f.applyUntil && f.resultAt && new Date(f.resultAt) < new Date(f.applyUntil)) e.resultAt = t('work.form.errResultBefore')
      if (f.withBundle && f.shipAt && f.resultAt && new Date(f.shipAt) < new Date(f.resultAt)) e.shipAt = t('work.form.errShipBefore')
    }
    if (f.audience === 'some' && f.partners.length === 0) e.partners = t('work.form.errPartners')
    if (f.audience === 'minTier' && !f.minTier) e.minTier = t('work.form.errMinTier')
    return e
  }, [f, t, places, cash, campaign, boost, canPayouts, canApprove, locked])
  // Stock is held only when the campaign opens, so a short bundle never blocks saving a draft.
  const checkStock = !status || status === 'draft' || status === 'open' || status === 'closed'
  /** In the store for this product, counting what this campaign already holds. */
  const inStore = (id: string, prLeft?: number) => {
    if (!checkStock || prLeft === undefined) return undefined
    const holds = status === 'open' || status === 'closed'
    const line = holds ? (campaign?.reward?.bundle ?? []).find((x) => (typeof x.product === 'string' ? x.product : x.product._id) === id) : undefined
    return prLeft + (line ? line.qty * (campaign?.places ?? 0) : 0)
  }
  const shortLine =
    !boost && f.withBundle ? f.bundle.find((b) => (Number(b.qty) || 0) * (places || 0) > (inStore(b.product._id, b.product.prLeft) ?? Infinity)) : undefined
  const bundleStockError = shortLine ? t('work.form.errBundleStock', { name: pick(shortLine.product.nameAr, shortLine.product.nameEn) }) : undefined
  // Opening needs the dates too.
  const openErrors = useMemo(() => {
    const e: Record<string, string> = {}
    if (!boost) {
      if (!f.applyUntil) e.applyUntil = t('work.form.errNeedDate')
      if (!f.resultAt) e.resultAt = t('work.form.errNeedDate')
      if (f.withBundle && !f.shipAt) e.shipAt = t('work.form.errNeedDate')
    }
    return e
  }, [f, boost, t])
  const err1 = (k: string, open = false) => (tried ? errors[k] ?? (open && !locked ? openErrors[k] : undefined) : undefined)

  function payload(): Partial<CampaignPayload> {
    const dos = f.dos.filter((x) => x.ar.trim() || x.en.trim()).map((x) => ({ ar: x.ar.trim(), en: x.en.trim() }))
    const donts = f.donts.filter((x) => x.ar.trim() || x.en.trim()).map((x) => ({ ar: x.ar.trim(), en: x.en.trim() }))
    const p: Partial<CampaignPayload> = {
      kind: f.kind,
      titleAr: f.titleAr.trim(), titleEn: f.titleEn.trim(),
      descAr: f.descAr.trim(), descEn: f.descEn.trim(),
      audience: f.audience,
      minTier: f.audience === 'minTier' ? f.minTier : null,
      partners: f.audience === 'some' ? f.partners.map((x) => x._id) : [],
    }
    if (!boost) {
      p.goalAr = f.goalAr.trim(); p.goalEn = f.goalEn.trim()
      p.dos = dos; p.donts = donts
      p.exampleUrl = f.exampleUrl.trim() || null
      p.places = places
      p.applyUntil = fromLocalInput(f.applyUntil)
      p.resultAt = fromLocalInput(f.resultAt)
      if (f.withBundle) p.shipAt = fromLocalInput(f.shipAt)
      p.reward = {
        ...(canPayouts ? { cash } : {}),
        bundle: f.withBundle ? f.bundle.map((b) => ({ product: b.product._id, qty: Number(b.qty) })) : [],
      }
    }
    if (!locked) p.openAt = boost ? null : fromLocalInput(f.openAt)
    if (!boost && canApprove && !locked) p.budget = { cash: f.budgetCash === '' ? null : Number(f.budgetCash), units: !f.withBundle || f.budgetUnits === '' ? null : Number(f.budgetUnits) }
    p.coverImage = f.coverImage.trim() || null
    if (f.kind === 'content') {
      p.content = {
        types: f.types,
        count: Number(f.count),
        ...(f.minSeconds ? { minSeconds: Number(f.minSeconds) } : {}),
        ...(f.maxSeconds ? { maxSeconds: Number(f.maxSeconds) } : {}),
      }
    }
    if (f.kind === 'sales') {
      p.sales = { metric: f.metric, target: Number(f.target), days: Number(f.days) }
      p.startsAt = fromLocalInput(f.startsAt)
      p.endsAt = fromLocalInput(f.endsAt)
    }
    if (boost) {
      p.boost = { products: f.boostProducts.map((x) => x._id), extraRate: Number(f.extraRate), ...(canPayouts ? { budget: f.budget === '' ? null : Number(f.budget) } : {}) }
      p.startsAt = fromLocalInput(f.startsAt)
      p.endsAt = fromLocalInput(f.endsAt)
    }
    // Once it is open the server refuses the whole save if any of these is sent.
    if (locked) for (const k of ['kind', 'reward', 'content', 'sales', 'boost'] as const) delete p[k]
    return p
  }

  /** Down (or up) to the first message, once it is drawn. */
  function jumpToError() {
    window.setTimeout(() => {
      const first = fields.current?.querySelector<HTMLElement>('[role="alert"]')
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      first?.parentElement?.querySelector<HTMLElement>('input:not(:disabled), textarea, button[role="combobox"]')?.focus({ preventScroll: true })
    }, 60)
  }

  async function submit(mode: 'draft' | 'open' | 'save') {
    setTried(true)
    // A draft holds nothing from the store, so a short bundle stops only the other two.
    if (Object.keys(errors).length > 0 || (mode === 'open' && Object.keys(openErrors).length > 0) || (mode !== 'draft' && shortLine)) {
      setNeedsFix(true)
      jumpToError()
      return
    }
    setNeedsFix(false)
    setBusy(mode)
    try {
      let saved: CampaignFull | undefined
      if (campaign) {
        saved = (await updateCampaign(campaign._id, payload())).data
        if (mode === 'open') saved = (await campaignAction(campaign._id, 'open')).data ?? saved
      } else {
        saved = (await createCampaign(payload() as CampaignPayload, mode === 'open')).data
      }
      toast.success(t(mode === 'open' ? (!canApprove ? 'work.toast.asked' : saved?.status === 'scheduled' ? 'work.toast.scheduled' : 'work.toast.opened') : 'work.toast.saved'))
      navigate(adminCampaignPath(saved?._id ?? campaign?._id ?? ''))
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(null)
    }
  }

  // Live partner card.
  const [now] = useState(() => Date.now())
  const later = !boost && f.openAt !== '' && new Date(f.openAt).getTime() > now
  const card: CampaignCard = useMemo(() => {
    const ms = f.applyUntil ? new Date(f.applyUntil).getTime() - now : NaN
    return {
      _id: 'preview',
      type: 'campaign',
      kind: f.kind,
      titleAr: f.titleAr,
      titleEn: f.titleEn,
      descAr: f.descAr,
      descEn: f.descEn,
      coverImage: f.coverImage || null,
      reward: boost ? undefined : { cash: canPayouts ? cash : undefined, bundle: f.withBundle ? f.bundle.map((b) => ({ name: pick(b.product.nameAr, b.product.nameEn), qty: Number(b.qty) || 1 })) : [] },
      places: boost ? null : places || null,
      applyUntil: f.applyUntil ? fromLocalInput(f.applyUntil) : null,
      daysLeft: Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 86400000)) : null,
      resultAt: f.resultAt ? fromLocalInput(f.resultAt) : null,
      boost: boost ? { extraRate: Number(f.extraRate) || 0, products: f.boostProducts.map((p) => ({ name: pick(p.nameAr, p.nameEn), image: p.image })) } : null,
      state: f.kind === 'boost' ? 'running' : 'open',
    }
  }, [f, boost, canPayouts, cash, places, pick, now])

  const previewBody = (
    <div className="flex flex-col gap-3">
      <PartnerCardPreview card={card} />
      {!boost && canPayouts && places > 0 && cash > 0 && (
        <p className="rounded-lg bg-primary-text/[0.05] px-3 py-2 text-sm text-primary-text/80">
          {t('work.form.maxCost', { places, cash: money(cash), total: money(places * cash) })}
        </p>
      )}
    </div>
  )

  const sec = 'flex flex-col gap-4'
  const kindOpts: CampaignKind[] = ['content', 'sales', 'boost']
  const typeOpts: ContentType[] = ['reel', 'post', 'story']

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div ref={fields} className="flex min-w-0 flex-col gap-5">
        <AdminButton variant="secondary" className="self-start xl:hidden" onClick={() => setPreview(true)}><Eye size={16} aria-hidden /> {t('work.form.previewTitle')}</AdminButton>
        {locked && (
          <p className="flex items-start gap-2.5 rounded-2xl border border-primary-text/10 bg-card px-4 py-3 text-sm text-primary-text/80">
            <Lock size={16} aria-hidden className="mt-0.5 shrink-0 text-primary-text/60" />
            {t('work.form.lockedNote')}
          </p>
        )}
        {campaign ? null : (
          <SectionCard title={t('work.form.kindTitle')}>
            <div role="radiogroup" aria-label={t('work.form.kindTitle')} className="grid gap-2 sm:grid-cols-3">
              {kindOpts.map((k) => {
                const on = f.kind === k
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set('kind', k)}
                    className={cn('flex flex-col gap-0.5 rounded-xl border p-3 text-start transition-colors', on ? 'border-accent/60 bg-accent/10' : 'border-primary-text/10 hover:border-primary-text/25')}
                  >
                    <span className={cn('text-sm font-bold', on ? 'text-accent' : 'text-primary-text')}>{t(`work.kind.${k}`)}</span>
                    <span className="text-xs text-primary-text/55">{t(`work.kindHelp.${k}`)}</span>
                  </button>
                )
              })}
            </div>
          </SectionCard>
        )}

        {f.kind === 'content' && (
          <SectionCard title={t('work.form.needTitle')} className={cn(locked && 'order-last')}>
            <div className={sec}>
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-primary-text">{t('work.form.types')}</span>
                <div className="flex flex-wrap gap-2">
                  {typeOpts.map((x) => {
                    const on = f.types.includes(x)
                    return (
                      <button key={x} type="button" aria-pressed={on} disabled={locked} onClick={() => set('types', on ? f.types.filter((y) => y !== x) : [...f.types, x])} className={cn('rounded-full border px-3.5 py-1.5 text-sm disabled:opacity-60', on ? 'border-accent/60 bg-accent/10 font-medium text-accent' : 'border-primary-text/10 text-primary-text/70')}>
                        {t(`work.contentType.${x}`)}
                      </button>
                    )
                  })}
                </div>
                {err1('types') && <p className="text-xs text-support-error" role="alert">{err1('types')}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <AdminField label={t('work.form.count')} error={err1('count')}>
                  {({ id }) => <AdminNumberInput id={id} min={1} max={10} value={f.count} disabled={locked} onValueChange={(v) => set('count', v)} />}
                </AdminField>
                <AdminField label={t('work.form.minSeconds')}>
                  {({ id }) => <AdminNumberInput id={id} min={1} value={f.minSeconds} disabled={locked} suffix={t('work.form.sec')} onValueChange={(v) => set('minSeconds', v)} />}
                </AdminField>
                <AdminField label={t('work.form.maxSeconds')}>
                  {({ id }) => <AdminNumberInput id={id} min={1} value={f.maxSeconds} disabled={locked} suffix={t('work.form.sec')} onValueChange={(v) => set('maxSeconds', v)} />}
                </AdminField>
              </div>
              <p className="text-xs text-primary-text/55">{t('work.form.contentFixed')}</p>
            </div>
          </SectionCard>
        )}

        {f.kind === 'sales' && (
          <SectionCard title={t('work.form.needTitle')} className={cn(locked && 'order-last')}>
            <div className={sec}>
              <Segmented<'orders' | 'sales'>
                value={f.metric}
                onChange={(v) => set('metric', v)}
                label={t('work.form.metric')}
                disabled={locked}
                options={[{ value: 'orders', label: t('work.form.metricOrders') }, { value: 'sales', label: t('work.form.metricSales') }]}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField label={t('work.form.target')} error={err1('target')}>
                  {({ id }) => <AdminNumberInput id={id} min={1} value={f.target} disabled={locked} suffix={t(f.metric === 'orders' ? 'work.form.ordersUnit' : 'common.egp')} onValueChange={(v) => set('target', v)} />}
                </AdminField>
                <AdminField label={t('work.form.within')} error={err1('days')} help={t('work.form.withinHelp')}>
                  {({ id }) => <AdminNumberInput id={id} min={1} value={f.days} disabled={locked} suffix={t('work.form.daysUnit')} onValueChange={(v) => set('days', v)} />}
                </AdminField>
              </div>
            </div>
          </SectionCard>
        )}

        <SectionCard title={t('work.form.textTitle')} subtitle={t('work.form.textHelp')}>
          <div className={sec}>
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField label={t('work.form.titleAr')} error={err1('titleAr')}>
                {({ id }) => <input id={id} className={adminInputClass} maxLength={80} value={f.titleAr} onChange={(e) => set('titleAr', e.target.value)} />}
              </AdminField>
              <AdminField label={t('work.form.titleEn')} error={err1('titleEn')}>
                {({ id }) => <input id={id} dir="ltr" className={adminInputClass} maxLength={80} value={f.titleEn} onChange={(e) => set('titleEn', e.target.value)} />}
              </AdminField>
              <AdminField label={t('work.form.descAr')}>
                {({ id }) => <textarea id={id} className={textArea} maxLength={600} value={f.descAr} onChange={(e) => set('descAr', e.target.value)} />}
              </AdminField>
              <AdminField label={t('work.form.descEn')}>
                {({ id }) => <textarea id={id} dir="ltr" className={textArea} maxLength={600} value={f.descEn} onChange={(e) => set('descEn', e.target.value)} />}
              </AdminField>
              {!boost && (
                <>
                  <AdminField label={t('work.form.goalAr')}>
                    {({ id }) => <input id={id} className={adminInputClass} maxLength={200} value={f.goalAr} onChange={(e) => set('goalAr', e.target.value)} />}
                  </AdminField>
                  <AdminField label={t('work.form.goalEn')}>
                    {({ id }) => <input id={id} dir="ltr" className={adminInputClass} maxLength={200} value={f.goalEn} onChange={(e) => set('goalEn', e.target.value)} />}
                  </AdminField>
                </>
              )}
            </div>
            {!boost && (
              <>
                <BilingualList label={t('work.form.dos')} rows={f.dos} onChange={(r) => set('dos', r)} />
                <BilingualList label={t('work.form.donts')} rows={f.donts} onChange={(r) => set('donts', r)} />
              </>
            )}
            <CoverField value={f.coverImage} onChange={(url) => set('coverImage', url)} />
            <div className="grid gap-4 empty:hidden sm:grid-cols-2">
              {!boost && (
                <AdminField label={t('work.form.example')} help={t('work.form.exampleHelp')}>
                  {({ id }) => <input id={id} dir="ltr" type="url" className={adminInputClass} placeholder="https://" value={f.exampleUrl} onChange={(e) => set('exampleUrl', e.target.value)} />}
                </AdminField>
              )}
            </div>
          </div>
        </SectionCard>

        {boost ? (
          <SectionCard title={t('work.form.boostTitle')} subtitle={t('work.form.boostHelp')}>
            <div className={sec}>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-primary-text">{t('work.form.boostProducts')}</span>
                {f.boostProducts.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {f.boostProducts.map((p) => (
                      <span key={p._id} className="inline-flex items-center gap-1 rounded-full bg-accent/10 py-1 ps-3 pe-1.5 text-sm text-accent">
                        {pick(p.nameAr, p.nameEn)}
                        <button type="button" disabled={locked} aria-label={t('common.remove')} className="rounded-full p-0.5 hover:bg-accent/15" onClick={() => set('boostProducts', f.boostProducts.filter((x) => x._id !== p._id))}>
                          <X size={13} aria-hidden />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {f.boostProducts.length < 10 && <ProductPicker disabled={locked} exclude={f.boostProducts.map((p) => p._id)} onPick={(p) => set('boostProducts', [...f.boostProducts, p])} />}
                {err1('boostProducts') && <p className="text-xs text-support-error" role="alert">{err1('boostProducts')}</p>}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField label={t('work.form.extraRate')} help={t('work.form.extraRateHelp')} error={err1('extraRate')}>
                  {({ id }) => <AdminNumberInput id={id} min={1} max={30} value={f.extraRate} disabled={locked} suffix="%" onValueChange={(v) => set('extraRate', v)} />}
                </AdminField>
                {canPayouts && (
                  <AdminField label={t('work.form.budget')} help={t('work.form.budgetHelp')} error={err1('budget')}>
                    {({ id }) => <AdminNumberInput id={id} min={0} value={f.budget} disabled={locked} suffix={t('common.egp')} onValueChange={(v) => set('budget', v)} />}
                  </AdminField>
                )}
                {canPayouts && f.budget === '' && <NoBudgetNote className="sm:col-span-2" />}
                <DateField label={t('work.form.startsAt')} value={f.startsAt} disabled={locked} onChange={(v) => set('startsAt', v)} error={err1('dates')} />
                <DateField label={t('work.form.endsAt')} value={f.endsAt} onChange={(v) => set('endsAt', v)} />
              </div>
            </div>
          </SectionCard>
        ) : (
          <>
            <SectionCard title={t('work.form.rewardTitle')}>
              <div className={sec}>
                <Segmented<'cash' | 'bundle'>
                  value={f.withBundle ? 'bundle' : 'cash'}
                  onChange={(v) => set('withBundle', v === 'bundle')}
                  label={t('work.form.rewardTitle')}
                  disabled={locked}
                  options={[{ value: 'cash', label: t('work.form.cashOnly') }, { value: 'bundle', label: t('work.form.cashAndBundle') }]}
                />
                <p className="text-xs text-primary-text/55">{t(f.withBundle ? 'work.form.cashAndBundleHelp' : 'work.form.cashOnlyHelp')}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  {canPayouts && (
                    <AdminField label={t('work.form.cash')} error={err1('cash')}>
                      {({ id }) => <AdminNumberInput id={id} min={0} value={f.cash} disabled={locked} suffix={t('common.egp')} onValueChange={(v) => set('cash', v)} />}
                    </AdminField>
                  )}
                  <AdminField label={t('work.form.places')} error={err1('places')}>
                    {({ id }) => <AdminNumberInput id={id} min={1} max={500} value={f.places} suffix={t('work.form.placesUnit')} onValueChange={(v) => set('places', v)} />}
                  </AdminField>
                </div>
                {f.withBundle && (
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-primary-text">{t('work.form.bundle')}</span>
                    {f.bundle.map((b, i) => {
                      const need = (Number(b.qty) || 0) * (places || 0)
                      const store = inStore(b.product._id, b.product.prLeft)
                      return (
                        <div key={b.product._id} className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <ProductThumb src={b.product.image} />
                            <span className="min-w-[8rem] flex-1 text-sm text-primary-text">
                              {pick(b.product.nameAr, b.product.nameEn)}
                            </span>
                            <div className="flex items-center gap-2 max-sm:w-full">
                              <div className="w-36 max-sm:flex-1">
                                <AdminNumberInput aria-label={t('work.form.qtyPer')} min={1} value={b.qty} disabled={locked} suffix={t('work.form.perPartner')} onValueChange={(v) => set('bundle', f.bundle.map((x, j) => (j === i ? { ...x, qty: v } : x)))} />
                              </div>
                              <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} disabled={locked} onClick={() => set('bundle', f.bundle.filter((_, j) => j !== i))}>
                                <Trash2 size={15} aria-hidden />
                              </AdminButton>
                            </div>
                          </div>
                          {store !== undefined && <StockLine units={need} store={store} />}
                        </div>
                      )
                    })}
                    {!locked && <ProductPicker exclude={f.bundle.map((b) => b.product._id)} onPick={(p) => set('bundle', [...f.bundle, { product: p, qty: '1' }])} />}
                    {(err1('bundle') ?? (tried && bundleStockError)) && <p className="text-xs text-support-error" role="alert">{err1('bundle') ?? bundleStockError}</p>}
                  </div>
                )}
                {canApprove && !locked && (
                  <div className="grid gap-4 border-t border-primary-text/10 pt-4 sm:grid-cols-2">
                    <AdminField label={t('work.budget.cash')} help={t('work.budget.formHelp')} error={err1('budgetCash')}>
                      {({ id }) => <AdminNumberInput id={id} min={0} placeholder={t('work.budget.none')} value={f.budgetCash} suffix={t('common.egp')} onValueChange={(v) => set('budgetCash', v)} />}
                    </AdminField>
                    {f.withBundle && (
                      <AdminField label={t('work.budget.units')} error={err1('budgetUnits')}>
                        {({ id }) => <AdminNumberInput id={id} min={0} placeholder={t('work.budget.none')} value={f.budgetUnits} suffix={t('work.budget.unit_units')} onValueChange={(v) => set('budgetUnits', v)} />}
                      </AdminField>
                    )}
                    {((Number(f.cash) > 0 && f.budgetCash === '') || (f.withBundle && f.budgetUnits === '')) && <NoBudgetNote className="sm:col-span-2" />}
                  </div>
                )}
              </div>
            </SectionCard>

            <SectionCard title={t('work.form.datesTitle')}>
              <div className={sec}>
                <div className="grid gap-4 sm:grid-cols-3">
                  {!locked && <DateField label={t('work.form.openAt')} value={f.openAt} onChange={(v) => set('openAt', v)} error={errors.openAt} help={t('work.form.openAtHelp')} />}
                  <DateField label={t('work.form.applyUntil')} value={f.applyUntil} onChange={(v) => set('applyUntil', v)} error={err1('applyUntil', true)} />
                  <DateField label={t('work.form.resultAt')} value={f.resultAt} onChange={(v) => set('resultAt', v)} error={errors.resultAt ?? err1('resultAt', true)} />
                  {f.withBundle && <DateField label={t('work.form.shipAt')} value={f.shipAt} onChange={(v) => set('shipAt', v)} error={errors.shipAt ?? err1('shipAt', true)} />}
                  {f.kind === 'sales' && (
                    <>
                      <DateField label={t('work.form.startsAtOpt')} value={f.startsAt} disabled={locked} onChange={(v) => set('startsAt', v)} help={t('work.form.salesWindowHelp')} />
                      <DateField label={t('work.form.endsAtOpt')} value={f.endsAt} disabled={locked} onChange={(v) => set('endsAt', v)} />
                    </>
                  )}
                </div>
              </div>
            </SectionCard>
          </>
        )}

        <SectionCard title={t('work.form.audienceTitle')}>
          <div className={sec}>
            <Segmented<Audience>
              value={f.audience}
              onChange={(v) => set('audience', v)}
              label={t('work.form.audienceTitle')}
              options={(['all', 'minTier', 'some'] as const).map((a) => ({ value: a, label: t(`work.form.audience_${a}`) }))}
            />
            {f.audience === 'minTier' && (
              <AdminField label={t('work.form.minTier')} error={err1('minTier')}>
                {({ id }) => (
                  <Select
                    id={id}
                    value={f.minTier}
                    placeholder={t('work.form.pickTier')}
                    onValueChange={(v) => set('minTier', v)}
                    options={tiers.map((x) => ({ value: x.key, label: pick(x.nameAr, x.nameEn) }))}
                  />
                )}
              </AdminField>
            )}
            {f.audience === 'some' && (
              <AdminField label={t('work.form.somePartners')} error={err1('partners')}>
                {() => <PartnerPicker value={f.partners} onChange={(v) => set('partners', v)} />}
              </AdminField>
            )}
          </div>
        </SectionCard>
      </div>

      <aside className="hidden flex-col gap-3 xl:sticky xl:top-24 xl:flex" aria-label={t('work.form.previewTitle')}>
        <SectionCard title={t('work.form.previewTitle')} subtitle={t('work.form.previewHelp')}>{previewBody}</SectionCard>
      </aside>
      <Dialog open={preview} onClose={() => setPreview(false)} size="sm" title={t('work.form.previewTitle')}>{previewBody}</Dialog>

      <SaveBar
        dirty={dirty}
        saved={Boolean(campaign)}
        problem={needsFix && (Object.keys(errors).length > 0 || (!locked && Object.keys(openErrors).length > 0) || Boolean(shortLine))}
        onProblem={jumpToError}
        backTo={campaign ? adminCampaignPath(campaign._id) : ADMIN_PARTNER_CAMPAIGNS_PATH}
      >
        {!campaign || status === 'draft' ? (
          <>
            <AdminButton variant="secondary" loading={busy === 'draft'} disabled={busy !== null} onClick={() => void submit('draft')}>{t('work.form.saveDraft')}</AdminButton>
            <AdminButton loading={busy === 'open'} disabled={busy !== null} onClick={() => void submit('open')}>{t(!canApprove ? 'work.approval.ask' : boost ? 'work.form.startBoost' : later ? 'work.form.schedule' : 'work.form.openNow')}</AdminButton>
          </>
        ) : (
          <AdminButton loading={busy === 'save'} disabled={busy !== null || !dirty} onClick={() => void submit('save')}>{t('work.form.saveChanges')}</AdminButton>
        )}
      </SaveBar>
    </div>
  )
}
