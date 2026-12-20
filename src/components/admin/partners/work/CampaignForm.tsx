// Campaign form (content / sales / boost) with the live partner card beside it.
import { Plus, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getLevels } from '../../../../api/partnerAdmin'
import { campaignAction, createCampaign, updateCampaign } from '../../../../api/partnerWork.admin'
import { adminCampaignPath } from '../../../../config/routes'
import { useToast } from '../../../../context/ToastContext'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import { cn } from '../../../../lib/cn'
import type {
  Audience,
  Bilingual,
  CampaignCard,
  CampaignFull,
  CampaignKind,
  CampaignPayload,
  ContentType,
  ProductRef,
} from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { Select } from '../../ui/Select'
import { SectionCard, Segmented } from '../hub/kit'
import { fromLocalInput, textArea, toLocalInput, useWork, type PickedPartner } from './helpers'
import { PartnerCardPreview, PartnerPicker, ProductPicker, StockWarn } from './shared'

interface Form {
  kind: CampaignKind
  titleAr: string
  titleEn: string
  descAr: string
  descEn: string
  goalAr: string
  goalEn: string
  dos: Bilingual[]
  donts: Bilingual[]
  coverImage: string
  exampleUrl: string
  types: ContentType[]
  count: string
  minSeconds: string
  maxSeconds: string
  metric: 'orders' | 'sales'
  target: string
  days: string
  boostProducts: ProductRef[]
  extraRate: string
  budget: string
  places: string
  withBundle: boolean
  cash: string
  bundle: { product: ProductRef; qty: string }[]
  audience: Audience
  minTier: string
  partners: PickedPartner[]
  applyUntil: string
  resultAt: string
  shipAt: string
  startsAt: string
  endsAt: string
}

const asRef = (p: ProductRef | string): ProductRef => (typeof p === 'string' ? { _id: p, nameAr: p } : p)

function emptyForm(kind: CampaignKind = 'content'): Form {
  return {
    kind,
    titleAr: '', titleEn: '', descAr: '', descEn: '', goalAr: '', goalEn: '',
    dos: [], donts: [], coverImage: '', exampleUrl: '',
    types: ['reel'], count: '1', minSeconds: '', maxSeconds: '',
    metric: 'orders', target: '', days: '7',
    boostProducts: [], extraRate: '5', budget: '',
    places: '', withBundle: false, cash: '', bundle: [],
    audience: 'all', minTier: '', partners: [],
    applyUntil: '', resultAt: '', shipAt: '', startsAt: '', endsAt: '',
  }
}

function fromCampaign(c: CampaignFull): Form {
  return {
    kind: c.kind,
    titleAr: c.titleAr ?? '', titleEn: c.titleEn ?? '', descAr: c.descAr ?? '', descEn: c.descEn ?? '', goalAr: c.goalAr ?? '', goalEn: c.goalEn ?? '',
    dos: (c.dos ?? []).map((x) => ({ ar: x.ar, en: x.en })),
    donts: (c.donts ?? []).map((x) => ({ ar: x.ar, en: x.en })),
    coverImage: c.coverImage ?? '', exampleUrl: c.exampleUrl ?? '',
    types: c.content?.types ?? ['reel'], count: String(c.content?.count ?? 1),
    minSeconds: c.content?.minSeconds ? String(c.content.minSeconds) : '', maxSeconds: c.content?.maxSeconds ? String(c.content.maxSeconds) : '',
    metric: c.sales?.metric ?? 'orders', target: c.sales ? String(c.sales.target) : '', days: String(c.sales?.days ?? 7),
    boostProducts: (c.boost?.products ?? []).map(asRef), extraRate: String(c.boost?.extraRate ?? 5), budget: c.boost?.budget != null ? String(c.boost.budget) : '',
    places: c.places != null ? String(c.places) : '',
    withBundle: (c.reward?.bundle ?? []).length > 0,
    cash: c.reward?.cash ? String(c.reward.cash) : '',
    bundle: (c.reward?.bundle ?? []).map((b) => ({ product: asRef(b.product), qty: String(b.qty) })),
    audience: c.audience ?? 'all', minTier: c.minTier ?? '',
    partners: (c.partners ?? []).map((p) => (typeof p === 'string' ? { _id: p, name: p } : { _id: p._id, name: p.name ?? p._id, code: p.code })),
    applyUntil: toLocalInput(c.applyUntil), resultAt: toLocalInput(c.resultAt), shipAt: toLocalInput(c.shipAt),
    startsAt: toLocalInput(c.startsAt), endsAt: toLocalInput(c.endsAt),
  }
}

function BilingualList({
  label,
  help,
  rows,
  onChange,
  disabled,
  max = 8,
}: {
  label: string
  help?: string
  rows: Bilingual[]
  onChange: (r: Bilingual[]) => void
  disabled?: boolean
  max?: number
}) {
  const { t } = useWork()
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-primary-text">{label}</span>
      {help && <p className="text-xs text-primary-text/55">{help}</p>}
      {rows.map((r, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="grid flex-1 gap-2 sm:grid-cols-2">
            <input aria-label={`${label} ${i + 1} (ar)`} className={adminInputClass} maxLength={200} value={r.ar} disabled={disabled} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, ar: e.target.value } : x)))} />
            <input aria-label={`${label} ${i + 1} (en)`} dir="ltr" className={adminInputClass} maxLength={200} value={r.en} disabled={disabled} onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
          </div>
          <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} disabled={disabled} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
            <X size={15} aria-hidden />
          </AdminButton>
        </div>
      ))}
      {rows.length < max && (
        <AdminButton variant="ghost" size="sm" className="self-start" disabled={disabled} onClick={() => onChange([...rows, { ar: '', en: '' }])}>
          <Plus size={14} aria-hidden /> {t('work.form.addRow')}
        </AdminButton>
      )}
    </div>
  )
}

function DateField({ label, value, onChange, error, disabled, help }: { label: string; value: string; onChange: (v: string) => void; error?: string; disabled?: boolean; help?: string }) {
  return (
    <AdminField label={label} error={error} help={help}>
      {({ id }) => <input id={id} type="datetime-local" dir="ltr" className={adminInputClass} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />}
    </AdminField>
  )
}

export function CampaignForm({ campaign }: { campaign: CampaignFull | null }) {
  const { t, pick, money, err } = useWork()
  const toast = useToast()
  const navigate = useNavigate()
  const { can } = useAdminPermissions()
  const canPayouts = can('partnerPayouts', 'read')
  const status = campaign?.status
  const locked = !!status && status !== 'draft' // open/closed: text, dates, places, audience only
  const [f, setF] = useState<Form>(() => (campaign ? fromCampaign(campaign) : emptyForm()))
  const [tried, setTried] = useState(false)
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
      if (f.applyUntil && f.resultAt && new Date(f.resultAt) < new Date(f.applyUntil)) e.dates = t('work.form.errDatesOrder')
      if (f.withBundle && f.shipAt && f.resultAt && new Date(f.shipAt) < new Date(f.resultAt)) e.dates = t('work.form.errDatesOrder')
    }
    if (f.audience === 'some' && f.partners.length === 0) e.partners = t('work.form.errPartners')
    if (f.audience === 'minTier' && !f.minTier) e.minTier = t('work.form.errMinTier')
    return e
  }, [f, t, places, cash, campaign, boost, canPayouts])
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
  const err1 = (k: string, open = false) => (tried ? errors[k] ?? (open ? openErrors[k] : undefined) : undefined)

  function payload(): CampaignPayload {
    const dos = f.dos.filter((x) => x.ar.trim() || x.en.trim()).map((x) => ({ ar: x.ar.trim(), en: x.en.trim() }))
    const donts = f.donts.filter((x) => x.ar.trim() || x.en.trim()).map((x) => ({ ar: x.ar.trim(), en: x.en.trim() }))
    const p: CampaignPayload = {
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
    return p
  }

  async function submit(mode: 'draft' | 'open' | 'save') {
    setTried(true)
    if (Object.keys(errors).length > 0) return
    if (mode === 'open' && Object.keys(openErrors).length > 0) return
    setBusy(mode)
    try {
      let saved: CampaignFull | undefined
      if (campaign) {
        saved = (await updateCampaign(campaign._id, payload())).data
        if (mode === 'open') await campaignAction(campaign._id, 'open')
      } else {
        saved = (await createCampaign(payload(), mode === 'open')).data
      }
      toast.success(t(mode === 'open' ? 'work.toast.opened' : 'work.toast.saved'))
      navigate(adminCampaignPath(saved?._id ?? campaign?._id ?? ''))
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(null)
    }
  }

  // Live partner card.
  const [now] = useState(() => Date.now())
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

  const sec = 'flex flex-col gap-4'
  const kindOpts: CampaignKind[] = ['content', 'sales', 'boost']
  const typeOpts: ContentType[] = ['reel', 'post', 'story']

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-5">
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
                  disabled={!!campaign}
                  onClick={() => set('kind', k)}
                  className={cn('flex flex-col gap-0.5 rounded-xl border p-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-60', on ? 'border-accent/60 bg-accent/10' : 'border-primary-text/10 hover:border-primary-text/25')}
                >
                  <span className={cn('text-sm font-bold', on ? 'text-accent' : 'text-primary-text')}>{t(`work.kind.${k}`)}</span>
                  <span className="text-xs text-primary-text/55">{t(`work.kindHelp.${k}`)}</span>
                </button>
              )
            })}
          </div>
        </SectionCard>

        {f.kind === 'content' && (
          <SectionCard title={t('work.form.needTitle')}>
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
          <SectionCard title={t('work.form.needTitle')}>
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
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField label={t('work.form.cover')} help={t('work.form.coverHelp')}>
                {({ id }) => <input id={id} dir="ltr" type="url" className={adminInputClass} placeholder="https://" value={f.coverImage} onChange={(e) => set('coverImage', e.target.value)} />}
              </AdminField>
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
                      const left = b.product.prLeft
                      return (
                        <div key={b.product._id} className="flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="min-w-0 flex-1 truncate text-sm text-primary-text">
                              {pick(b.product.nameAr, b.product.nameEn)}
                              {left !== undefined && <span className="ms-2 text-xs text-primary-text/50">{t('work.product.prLeft', { n: left })}</span>}
                            </span>
                            <div className="w-36">
                              <AdminNumberInput aria-label={t('work.form.qtyPer')} min={1} value={b.qty} disabled={locked} suffix={t('work.form.perPartner')} onValueChange={(v) => set('bundle', f.bundle.map((x, j) => (j === i ? { ...x, qty: v } : x)))} />
                            </div>
                            <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} disabled={locked} onClick={() => set('bundle', f.bundle.filter((_, j) => j !== i))}>
                              <Trash2 size={15} aria-hidden />
                            </AdminButton>
                          </div>
                          {left !== undefined && need > left && <StockWarn>{t('work.form.stockShort', { left, more: need - left })}</StockWarn>}
                        </div>
                      )
                    })}
                    {!locked && <ProductPicker exclude={f.bundle.map((b) => b.product._id)} onPick={(p) => set('bundle', [...f.bundle, { product: p, qty: '1' }])} />}
                    {err1('bundle') && <p className="text-xs text-support-error" role="alert">{err1('bundle')}</p>}
                  </div>
                )}
              </div>
            </SectionCard>

            <SectionCard title={t('work.form.datesTitle')}>
              <div className={sec}>
                <div className="grid gap-4 sm:grid-cols-3">
                  <DateField label={t('work.form.applyUntil')} value={f.applyUntil} onChange={(v) => set('applyUntil', v)} error={err1('dates') ?? err1('applyUntil', true)} />
                  <DateField label={t('work.form.resultAt')} value={f.resultAt} onChange={(v) => set('resultAt', v)} error={err1('resultAt', true)} />
                  {f.withBundle && <DateField label={t('work.form.shipAt')} value={f.shipAt} onChange={(v) => set('shipAt', v)} error={err1('shipAt', true)} />}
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

        <div className="flex flex-wrap items-center justify-end gap-2">
          {tried && Object.keys(errors).length > 0 && <p className="me-auto text-sm text-support-error" role="alert">{t('work.form.fixErrors')}</p>}
          {!campaign || status === 'draft' ? (
            <>
              <AdminButton variant="secondary" loading={busy === 'draft'} disabled={busy !== null} onClick={() => void submit('draft')}>{t('work.form.saveDraft')}</AdminButton>
              <AdminButton loading={busy === 'open'} disabled={busy !== null} onClick={() => void submit('open')}>{t(boost ? 'work.form.startBoost' : 'work.form.openNow')}</AdminButton>
            </>
          ) : (
            <AdminButton loading={busy === 'save'} disabled={busy !== null} onClick={() => void submit('save')}>{t('common.save')}</AdminButton>
          )}
        </div>
      </div>

      <aside className="flex flex-col gap-3 xl:sticky xl:top-4" aria-label={t('work.form.previewTitle')}>
        <SectionCard title={t('work.form.previewTitle')} subtitle={t('work.form.previewHelp')}>
          <PartnerCardPreview card={card} />
          {!boost && canPayouts && places > 0 && cash > 0 && (
            <p className="rounded-lg bg-primary-text/[0.05] px-3 py-2 text-sm text-primary-text/80">
              {t('work.form.maxCost', { places, cash: money(cash), total: money(places * cash) })}
            </p>
          )}
        </SectionCard>
      </aside>
    </div>
  )
}
