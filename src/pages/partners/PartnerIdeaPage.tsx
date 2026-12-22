// "قدّم بفكرتك": the request for a product, with the idea the team reads.
import { CalendarClock, Gift, Lock, Sparkles, Truck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { applyBatch, getWorkBatch } from '../../api/partnerWork'
import { AddressDialog } from '../../components/partners/AddressDialog'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { AddressBox, Area, Consent, LoadError, ProductPicker, Section, Thumb } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/cn'
import type { PrAddressInfo, PrFormat, WorkDetail } from '../../types/partnerWork'
import { dayLabel } from '../../utils/partnerDash'
import { isGone, productName, workError, workPath, workStatusPath } from '../../utils/partnerWork'

const FORMATS: PrFormat[] = ['reel', 'post', 'stories3']
const MIN = 8

export function PartnerIdeaPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { id = '' } = useParams()
  const { data, failed, error, reload } = useLoad(() => getWorkBatch(id), [id])
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  if (data?.mine && data.mine.status !== 'invited') return <Navigate to={workStatusPath('batch', id)} replace />
  const gone = failed && !data && isGone(error)
  return (
    <DashPage title={t('pWork.idea.title')} how="campaigns" sub={t('pWork.batch.title')} back={workPath('batch', id)}>
      {gone || (data && data.state !== 'open') ? (
        <Empty icon={Lock} title={t('pWork.goneTitle')} text={t('pWork.goneText')}>
          <PLink kind="l" to={PARTNERS_CAMPAIGNS_PATH}>{t('pWork.seeOpen')}</PLink>
        </Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-40" /><Skeleton className="h-64" /></>
      ) : (
        <IdeaForm d={data} />
      )}
    </DashPage>
  )
}

function IdeaForm({ d }: { d: WorkDetail }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const navigate = useNavigate()
  const products = d.products.filter((p) => p.available)
  const [product, setProduct] = useState('')
  const [format, setFormat] = useState<PrFormat | ''>('')
  const [hook, setHook] = useState('')
  const [shows, setShows] = useState('')
  const [why, setWhy] = useState('')
  const [extra, setExtra] = useState('')
  const [consent, setConsent] = useState(true)
  const [address, setAddress] = useState<PrAddressInfo>(d.address)
  const [editing, setEditing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next: Record<string, string> = {}
    if (!product) next.product = t('pWork.idea.errProduct')
    if (!format) next.format = t('pWork.idea.errFormat')
    if (hook.trim().length < MIN) next.hook = t('pWork.idea.errText')
    if (shows.trim().length < MIN) next.shows = t('pWork.idea.errText')
    if (why.trim().length < MIN) next.why = t('pWork.idea.errText')
    if (!consent) next.consent = t('pWork.consentNeeded')
    setErrors(next)
    setProblem('')
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      await applyBatch(d._id, {
        product,
        format: format as PrFormat,
        idea: { hook: hook.trim(), shows: shows.trim(), why: why.trim(), ...(extra.trim() ? { extra: extra.trim() } : {}) },
        adsConsent: true,
      })
      toast.success(t('pWork.idea.sent'))
      void navigate(workStatusPath('batch', d._id), { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.code === 'ALREADY_IN') return void navigate(workStatusPath('batch', d._id), { replace: true })
      setProblem(workError(t, error))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid grid-cols-1 gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4">
      <section className="pp-card pc-free-why lg:col-span-2" aria-labelledby="pc-why">
        <h2 id="pc-why" className="pp-h2">{t('pWork.free.whyTitle')}</h2>
        <p>{t('pWork.free.line')}</p>
        {d.products.length ? (
          <div className="pc-free-gal" aria-label={t('pWork.free.youGet')}>
            {d.products.map((p) => <span key={p._id}><Thumb src={p.image} size={40} />{productName(p, i18n.language)}</span>)}
          </div>
        ) : null}
        <dl>
          <div><Sparkles size={17} strokeWidth={1.8} aria-hidden /><dd>{t('pWork.free.how')}</dd></div>
          {d.resultAt ? <div><CalendarClock size={17} strokeWidth={1.8} aria-hidden /><dd>{t('pWork.free.resultOn', { date: dayLabel(d.resultAt, i18n.language) })}</dd></div> : null}
          {d.shipAt ? <div><Truck size={17} strokeWidth={1.8} aria-hidden /><dd>{t('pWork.free.shipOn', { date: dayLabel(d.shipAt, i18n.language) })}</dd></div> : null}
          <div><Gift size={17} strokeWidth={1.8} aria-hidden /><dd>{d.deliverDays ? t('pWork.free.then', { days: d.deliverDays }) : t('pWork.free.thenPlain')}</dd></div>
        </dl>
      </section>
      <div className="flex flex-col gap-3 lg:gap-4">
        <section className="pp-card flex flex-col gap-3.5">
          <Section title={t('pWork.idea.product')}>
            {products.length ? <ProductPicker products={products} value={product} onChange={setProduct} label={t('pWork.idea.product')} /> : <p className="pp-m">{t('pWork.batch.noProducts')}</p>}
            {errors.product ? <span role="alert" className="pp-err">{errors.product}</span> : null}
          </Section>
          <Section title={t('pWork.idea.format')}>
            <div role="radiogroup" aria-label={t('pWork.idea.format')} className="flex flex-wrap gap-2">
              {FORMATS.map((f) => (
                <button key={f} type="button" role="radio" aria-checked={format === f} className={cn('pp-chip', format === f && 'on')} aria-pressed={format === f} onClick={() => setFormat(f)}>{t(`pWork.format.${f}`)}</button>
              ))}
            </div>
            {errors.format ? <span role="alert" className="pp-err">{errors.format}</span> : null}
          </Section>
        </section>
        <section className="pp-card flex flex-col gap-4">
          <Area label={t('pWork.idea.hook')} hint={t('pWork.idea.hookHint')} placeholder={t('pWork.idea.hookPlaceholder')} value={hook} onChange={setHook} max={300} error={errors.hook} />
          <Area label={t('pWork.idea.shows')} hint={t('pWork.idea.showsHint')} placeholder={t('pWork.idea.showsPlaceholder')} value={shows} onChange={setShows} max={500} rows={4} error={errors.shows} />
          <Area label={t('pWork.idea.why')} hint={t('pWork.idea.whyHint')} placeholder={t('pWork.idea.whyPlaceholder')} value={why} onChange={setWhy} max={300} error={errors.why} />
          <Area label={`${t('pWork.idea.extra')} ${t('pWork.optional')}`} hint={t('pWork.idea.extraHint')} value={extra} onChange={setExtra} max={300} />
        </section>
      </div>
      <div className="flex h-fit flex-col gap-3 lg:gap-4">
        <section className="pp-card flex flex-col gap-2">
          <h2 className="pp-h2">{t('pWork.idea.checkTitle')}</h2>
          <ul className="flex flex-col gap-1.5">{[1, 2, 3].map((n) => <li key={n} className="flex items-start gap-2.5"><span aria-hidden className="mt-[9px] size-1.5 flex-none rounded-full bg-[var(--pp-ok)]" />{t(`pWork.idea.check${n}`)}</li>)}</ul>
        </section>
        <section className="pp-card flex flex-col gap-3.5">
          <AddressBox info={address} onChange={() => setEditing(true)} />
          <Consent checked={consent} onChange={setConsent} />
          {errors.consent ? <span role="alert" className="pp-err">{errors.consent}</span> : null}
          {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
          <PButton type="submit" full loading={busy}>{t('pWork.idea.send')}</PButton>
          {d.resultAt ? <p className="pp-m pp-s">{t('pWork.idea.note', { date: dayLabel(d.resultAt, i18n.language) })}</p> : null}
        </section>
      </div>
      {editing ? <AddressDialog onClose={() => setEditing(false)} onSaved={(info) => { setAddress(info); setEditing(false) }} /> : null}
    </form>
  )
}
