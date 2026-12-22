// PR batch form with the live partner card beside it.
import { Plus, Trash2, X } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { batchAction, createBatch, updateBatch } from '../../../../api/partnerWork.admin'
import { adminBatchPath } from '../../../../config/routes'
import { useToast } from '../../../../context/ToastContext'
import type { BatchFull, BatchMin, BatchPayload, CampaignCard, ProductRef } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../../ui/AdminField'
import { Select } from '../../ui/Select'
import { adminInputClass } from '../../ui/adminInputStyles'
import { SectionCard } from '../hub/kit'
import { fromLocalInput, textArea, toLocalInput, useWork } from './helpers'
import { ProductPicker } from './pickers'
import { PartnerCardPreview, StockLine } from './shared'

interface Row {
  product: ProductRef
  units: string
}
interface Form {
  titleAr: string
  titleEn: string
  descAr: string
  descEn: string
  ideas: { ar: string; en: string }[]
  coverImage: string
  products: Row[]
  min: BatchMin
  closesAt: string
  resultAt: string
  shipAt: string
}

function fromBatch(b: BatchFull): Form {
  const n = Math.max(b.ideasAr?.length ?? 0, b.ideasEn?.length ?? 0)
  return {
    titleAr: b.titleAr ?? '',
    titleEn: b.titleEn ?? '',
    descAr: b.descAr ?? '',
    descEn: b.descEn ?? '',
    ideas: Array.from({ length: n }, (_, i) => ({ ar: b.ideasAr?.[i] ?? '', en: b.ideasEn?.[i] ?? '' })),
    coverImage: b.coverImage ?? '',
    products: b.products.map((p) => ({ product: p.product, units: String(p.units) })),
    min: b.content?.min ?? 'reel',
    closesAt: toLocalInput(b.closesAt),
    resultAt: toLocalInput(b.resultAt),
    shipAt: toLocalInput(b.shipAt),
  }
}

export function BatchForm({ batch }: { batch: BatchFull | null }) {
  const { t, pick, num, err } = useWork()
  const toast = useToast()
  const navigate = useNavigate()
  const [f, setF] = useState<Form>(() =>
    batch
      ? fromBatch(batch)
      : { titleAr: '', titleEn: '', descAr: '', descEn: '', ideas: [], coverImage: '', products: [], min: 'reel', closesAt: '', resultAt: '', shipAt: '' },
  )
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState<'draft' | 'open' | 'save' | null>(null)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }))
  const isDraft = !batch || batch.status === 'draft'
  const total = f.products.reduce((s, p) => s + (Number(p.units) || 0), 0)
  // Drafts hold nothing; after shipping there is nothing left to check.
  const checkStock = isDraft || batch?.status === 'open' || batch?.status === 'closed'
  /** In the store for this product, counting what this batch already holds. */
  const inStore = useCallback(
    (p: ProductRef) => {
      if (!checkStock || p.prLeft === undefined) return undefined
      const own = isDraft ? 0 : (batch?.products.find((x) => x.product._id === p._id)?.units ?? 0)
      return p.prLeft + own
    },
    [batch, checkStock, isDraft],
  )
  const shortStock = f.products.some((p) => Number(p.units) > (inStore(p.product) ?? Infinity))

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    const nm = (v: string) => v.trim().length >= 2 && v.trim().length <= 80
    if (!nm(f.titleAr)) e.titleAr = t('work.form.errTitle')
    if (!nm(f.titleEn)) e.titleEn = t('work.form.errTitle')
    if (f.products.length < 1 || f.products.length > 12) e.products = t('work.batchForm.errProducts')
    else if (f.products.some((p) => !Number.isInteger(Number(p.units)) || Number(p.units) < 0)) e.products = t('work.batchForm.errUnits')
    else if (total < 1) e.products = t('work.batchForm.errTotal')
    if (f.ideas.some((i) => i.ar.length > 120 || i.en.length > 120)) e.ideas = t('work.batchForm.errIdeas')
    const c = f.closesAt ? new Date(f.closesAt).getTime() : null
    const r = f.resultAt ? new Date(f.resultAt).getTime() : null
    const s = f.shipAt ? new Date(f.shipAt).getTime() : null
    if ((c && r && r < c) || (r && s && s < r)) e.dates = t('work.batchForm.errDates')
    return e
  }, [f, t, total])
  const openErrors = useMemo(() => {
    const e: Record<string, string> = {}
    if (!f.closesAt) e.closesAt = t('work.form.errNeedDate')
    if (!f.resultAt) e.resultAt = t('work.form.errNeedDate')
    if (!f.shipAt) e.shipAt = t('work.form.errNeedDate')
    return e
  }, [f, t])
  const e1 = (k: string, open = false) => (tried ? errors[k] ?? (open ? openErrors[k] : undefined) : undefined)
  const productsError = e1('products') ?? (tried && shortStock ? t('work.batchForm.errStock') : undefined)

  function payload(): BatchPayload {
    const ideas = f.ideas.filter((i) => i.ar.trim() || i.en.trim())
    return {
      titleAr: f.titleAr.trim(),
      titleEn: f.titleEn.trim(),
      descAr: f.descAr.trim(),
      descEn: f.descEn.trim(),
      ideasAr: ideas.map((i) => i.ar.trim()),
      ideasEn: ideas.map((i) => i.en.trim()),
      coverImage: f.coverImage.trim() || null,
      products: f.products.map((p) => ({ product: p.product._id, units: Number(p.units) })),
      content: { min: f.min },
      closesAt: fromLocalInput(f.closesAt),
      resultAt: fromLocalInput(f.resultAt),
      shipAt: fromLocalInput(f.shipAt),
    }
  }

  async function submit(mode: 'draft' | 'open' | 'save') {
    setTried(true)
    if (Object.keys(errors).length > 0) return
    if (mode === 'open' && Object.keys(openErrors).length > 0) return
    if (mode !== 'draft' && shortStock) return // a draft holds nothing
    setBusy(mode)
    try {
      let saved: BatchFull | undefined
      if (batch) {
        saved = (await updateBatch(batch._id, payload())).data
        if (mode === 'open') await batchAction(batch._id, 'open')
      } else {
        saved = (await createBatch(payload(), mode === 'open')).data
      }
      toast.success(t(mode === 'open' ? 'work.toast.opened' : 'work.toast.saved'))
      navigate(adminBatchPath(saved?._id ?? batch?._id ?? ''))
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(null)
    }
  }

  const [now] = useState(() => Date.now())
  const card: CampaignCard = useMemo(() => {
    const ms = f.closesAt ? new Date(f.closesAt).getTime() - now : NaN
    return {
      _id: 'preview',
      type: 'batch',
      kind: 'product',
      titleAr: f.titleAr,
      titleEn: f.titleEn,
      descAr: f.descAr,
      descEn: f.descEn,
      coverImage: f.coverImage || null,
      reward: { productChoice: f.products.length },
      places: total || null,
      applyUntil: fromLocalInput(f.closesAt),
      daysLeft: Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 86400000)) : null,
      resultAt: fromLocalInput(f.resultAt),
      shipAt: fromLocalInput(f.shipAt),
      state: 'open',
    }
  }, [f, total, now])

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-5">
        <SectionCard title={t('work.form.textTitle')} subtitle={t('work.form.textHelp')}>
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField label={t('work.form.titleAr')} error={e1('titleAr')}>
                {({ id }) => <input id={id} className={adminInputClass} maxLength={80} value={f.titleAr} onChange={(e) => set('titleAr', e.target.value)} />}
              </AdminField>
              <AdminField label={t('work.form.titleEn')} error={e1('titleEn')}>
                {({ id }) => <input id={id} dir="ltr" className={adminInputClass} maxLength={80} value={f.titleEn} onChange={(e) => set('titleEn', e.target.value)} />}
              </AdminField>
              <AdminField label={t('work.form.descAr')}>
                {({ id }) => <textarea id={id} className={textArea} maxLength={600} value={f.descAr} onChange={(e) => set('descAr', e.target.value)} />}
              </AdminField>
              <AdminField label={t('work.form.descEn')}>
                {({ id }) => <textarea id={id} dir="ltr" className={textArea} maxLength={600} value={f.descEn} onChange={(e) => set('descEn', e.target.value)} />}
              </AdminField>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-primary-text">{t('work.batchForm.ideas')}</span>
              <p className="text-xs text-primary-text/55">{t('work.batchForm.ideasHelp')}</p>
              {f.ideas.map((i, k) => (
                <div key={k} className="flex items-start gap-2">
                  <div className="grid flex-1 gap-2 sm:grid-cols-2">
                    <input aria-label={`${t('work.batchForm.idea')} ${k + 1} (ar)`} className={adminInputClass} maxLength={120} value={i.ar} onChange={(e) => set('ideas', f.ideas.map((x, j) => (j === k ? { ...x, ar: e.target.value } : x)))} />
                    <input aria-label={`${t('work.batchForm.idea')} ${k + 1} (en)`} dir="ltr" className={adminInputClass} maxLength={120} value={i.en} onChange={(e) => set('ideas', f.ideas.map((x, j) => (j === k ? { ...x, en: e.target.value } : x)))} />
                  </div>
                  <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} onClick={() => set('ideas', f.ideas.filter((_, j) => j !== k))}>
                    <X size={15} aria-hidden />
                  </AdminButton>
                </div>
              ))}
              {f.ideas.length < 6 && (
                <AdminButton variant="ghost" size="sm" className="self-start" onClick={() => set('ideas', [...f.ideas, { ar: '', en: '' }])}>
                  <Plus size={14} aria-hidden /> {t('work.batchForm.addIdea')}
                </AdminButton>
              )}
              {e1('ideas') && <p className="text-xs text-support-error" role="alert">{e1('ideas')}</p>}
            </div>
            <AdminField label={t('work.form.cover')} help={t('work.form.coverHelp')}>
              {({ id }) => <input id={id} dir="ltr" type="url" className={adminInputClass} placeholder="https://" value={f.coverImage} onChange={(e) => set('coverImage', e.target.value)} />}
            </AdminField>
          </div>
        </SectionCard>

        <SectionCard title={t('work.batchForm.productsTitle')} subtitle={t('work.batchForm.productsHelp')}>
          <div className="flex flex-col gap-3">
            {f.products.map((p, i) => {
              const store = inStore(p.product)
              return (
                <div key={p.product._id} className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-primary-text">{pick(p.product.nameAr, p.product.nameEn)}</span>
                    <div className="w-36">
                      <AdminNumberInput aria-label={t('work.batchForm.units')} min={0} value={p.units} suffix={t('work.batchForm.unit')} onValueChange={(v) => set('products', f.products.map((x, j) => (j === i ? { ...x, units: v } : x)))} />
                    </div>
                    <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} onClick={() => set('products', f.products.filter((_, j) => j !== i))}>
                      <Trash2 size={15} aria-hidden />
                    </AdminButton>
                  </div>
                  {store !== undefined && <StockLine units={Number(p.units) || 0} store={store} />}
                </div>
              )
            })}
            {f.products.length < 12 && <ProductPicker exclude={f.products.map((p) => p.product._id)} onPick={(p) => set('products', [...f.products, { product: p, units: '1' }])} />}
            {productsError && <p className="text-xs text-support-error" role="alert">{productsError}</p>}
            <p className="rounded-lg bg-primary-text/[0.05] px-3 py-2 text-sm text-primary-text/80">
              {t('work.batchForm.summary', { n: num(total) })} <span className="text-primary-text/55">{t('work.batchForm.summaryNote')}</span>
            </p>
          </div>
        </SectionCard>

        <SectionCard title={t('work.form.datesTitle')}>
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ['closesAt', 'work.batchForm.closesAt'],
                ['resultAt', 'work.form.resultAt'],
                ['shipAt', 'work.batchForm.shipAt'],
              ] as const
            ).map(([k, label]) => (
              <AdminField key={k} label={t(label)} error={e1(k, true) ?? (k === 'closesAt' ? e1('dates') : undefined)}>
                {({ id }) => <input id={id} type="datetime-local" dir="ltr" className={adminInputClass} value={f[k]} onChange={(e) => set(k, e.target.value)} />}
              </AdminField>
            ))}
          </div>
        </SectionCard>

        <SectionCard title={t('work.batchForm.contentTitle')}>
          <div className="grid gap-4 sm:grid-cols-3">
            <AdminField label={t('work.batchForm.minContent')}>
              {({ id }) => (
                <Select
                  id={id}
                  value={f.min}
                  onValueChange={(v) => set('min', v as BatchMin)}
                  options={(['reel', 'post', 'stories3'] as const).map((m) => ({ value: m, label: t(`work.format.${m}`) }))}
                />
              )}
            </AdminField>
            <AdminField label={t('work.batchForm.within')}>
              {({ id }) => <input id={id} className={adminInputClass} disabled value={t('work.batchForm.withinValue', { n: batch?.content?.deliverDays ?? 14 })} />}
            </AdminField>
            <AdminField label={t('work.batchForm.tag')}>
              {({ id }) => <input id={id} dir="ltr" className={adminInputClass} disabled value={batch?.content?.tag ?? '@oxxila.pharma'} />}
            </AdminField>
          </div>
        </SectionCard>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {tried && Object.keys(errors).length > 0 && <p className="me-auto text-sm text-support-error" role="alert">{t('work.form.fixErrors')}</p>}
          {isDraft ? (
            <>
              <AdminButton variant="secondary" loading={busy === 'draft'} disabled={busy !== null} onClick={() => void submit('draft')}>{t('work.form.saveDraft')}</AdminButton>
              <AdminButton loading={busy === 'open'} disabled={busy !== null} onClick={() => void submit('open')}>{t('work.form.openNow')}</AdminButton>
            </>
          ) : (
            <AdminButton loading={busy === 'save'} disabled={busy !== null} onClick={() => void submit('save')}>{t('common.save')}</AdminButton>
          )}
        </div>
      </div>

      <aside className="xl:sticky xl:top-4" aria-label={t('work.form.previewTitle')}>
        <SectionCard title={t('work.form.previewTitle')} subtitle={t('work.form.previewHelp')}>
          <PartnerCardPreview card={card} />
        </SectionCard>
      </aside>
    </div>
  )
}
