// Create / edit a challenge in one dialog.
import { Loader2, Plus, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createChallenge, getPartnerDirectory, updateChallenge } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { ChListItem, ChMetric, ChPayload, ChPeriod, ChRewardType } from '../../../../types/partnerAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { AdminSwitch } from '../../ui/AdminSwitch'
import { Dialog } from '../../ui/Dialog'
import { Select } from '../../ui/Select'
import { Segmented } from '../hub/kit'
import { errMsg, usePT } from '../hub/hooks'

type LevelForm = { target: string; rewardType: ChRewardType; value: string }
interface Form {
  nameAr: string
  nameEn: string
  descAr: string
  descEn: string
  rules: { ar: string; en: string }[]
  period: ChPeriod
  metric: ChMetric
  levels: LevelForm[]
  audience: 'all' | 'some'
  partners: { _id: string; name: string; code: string }[]
  startsAt: string
  endsAt: string
  isActive: boolean
}

const MAX_LEVELS = 8
const MAX_RULES = 8
const area = cn(adminInputClass, 'h-auto min-h-[72px] resize-y py-2.5 leading-6')

/** ISO → value for <input type="datetime-local"> in the browser's zone. */
function toLocalInput(iso?: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function emptyForm(): Form {
  return {
    nameAr: '',
    nameEn: '',
    descAr: '',
    descEn: '',
    rules: [],
    period: 'week',
    metric: 'orders',
    levels: [{ target: '', rewardType: 'cash', value: '' }],
    audience: 'all',
    partners: [],
    startsAt: '',
    endsAt: '',
    isActive: true,
  }
}

function fromChallenge(c: ChListItem): Form {
  return {
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    descAr: c.descAr ?? '',
    descEn: c.descEn ?? '',
    rules: (c.rules ?? []).map((r) => ({ ar: r.ar, en: r.en })),
    period: c.period,
    metric: c.metric,
    levels: c.levels.map((l) => ({ target: String(l.target), rewardType: l.rewardType, value: String(l.value) })),
    audience: c.audience,
    partners: c.partners ?? [],
    startsAt: toLocalInput(c.startsAt),
    endsAt: toLocalInput(c.endsAt),
    isActive: c.isActive,
  }
}

export function ChallengeModal({
  open,
  challenge,
  onClose,
  onSaved,
}: {
  open: boolean
  /** null = create. */
  challenge: ChListItem | null
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = usePT()
  const toast = useToast()
  const [form, setForm] = useState<Form>(emptyForm)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const [find, setFind] = useState('')
  const [found, setFound] = useState<{ _id: string; name: string; code: string }[]>([])

  useEffect(() => {
    if (!open) return
    setForm(challenge ? fromChallenge(challenge) : emptyForm())
    setTried(false)
    setFind('')
  }, [open, challenge])

  useEffect(() => {
    if (!find.trim()) {
      setFound([])
      return
    }
    const id = window.setTimeout(() => {
      getPartnerDirectory({ status: 'active', q: find, sort: 'name', page: 1, limit: 6 })
        .then((r) => setFound((r.data?.rows ?? []).map((x) => ({ _id: x._id, name: x.name, code: x.code }))))
        .catch(() => setFound([]))
    }, 300)
    return () => window.clearTimeout(id)
  }, [find])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }))

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    const nm = (v: string) => v.trim().length >= 2 && v.trim().length <= 80
    if (!nm(form.nameAr)) e.nameAr = t('ch.modal.errName')
    if (!nm(form.nameEn)) e.nameEn = t('ch.modal.errName')
    form.rules.forEach((r, i) => {
      if (!r.ar.trim() || !r.en.trim()) e[`rule${i}`] = t('ch.modal.errRule')
    })
    form.levels.forEach((l, i) => {
      const tg = Number(l.target)
      const v = Number(l.value)
      if (!Number.isFinite(tg) || tg < 1) e[`target${i}`] = t('ch.modal.errTarget')
      if (!Number.isFinite(v) || l.value === '' || v < 0 || (l.rewardType === 'boost' && v > 50) || (l.rewardType !== 'boost' && v <= 0)) {
        e[`value${i}`] = l.rewardType === 'boost' ? t('ch.modal.errBoost') : t('ch.modal.errValue')
      }
    })
    if (form.period === 'range') {
      const s = new Date(form.startsAt).getTime()
      const en = new Date(form.endsAt).getTime()
      if (!form.startsAt || !form.endsAt) e.dates = t('ch.modal.errDates')
      else if (!(en > s)) e.dates = t('ch.modal.errDatesOrder')
    }
    if (form.audience === 'some' && form.partners.length === 0) e.partners = t('ch.modal.errPartners')
    return e
  }, [form, t])
  const ok = Object.keys(errors).length === 0
  const err = (k: string) => (tried ? errors[k] : undefined)

  async function save() {
    setTried(true)
    if (!ok) return
    const body: ChPayload = {
      nameAr: form.nameAr.trim(),
      nameEn: form.nameEn.trim(),
      descAr: form.descAr.trim(),
      descEn: form.descEn.trim(),
      rules: form.rules.map((r) => ({ ar: r.ar.trim(), en: r.en.trim() })),
      period: form.period,
      metric: form.metric,
      levels: form.levels.map((l) => ({ target: Number(l.target), rewardType: l.rewardType, value: Number(l.value) })).sort((a, b) => a.target - b.target),
      audience: form.audience,
      ...(form.audience === 'some' ? { partners: form.partners.map((p) => p._id) } : { partners: [] }),
      ...(form.period === 'range' ? { startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() } : {}),
      isActive: form.isActive,
    }
    setBusy(true)
    try {
      if (challenge) await updateChallenge(challenge._id, body)
      else await createChallenge(body)
      toast.success(t(challenge ? 'ch.modal.savedEdit' : 'ch.modal.savedNew'))
      onSaved()
      onClose()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const unitSuffix = form.metric === 'sales' ? t('common.egp') : form.metric === 'orders' ? t('ch.unit.ordersShort') : form.metric === 'content' ? t('ch.unit.contentShort') : t('ch.unit.customersShort')
  const rewardSuffix = (r: ChRewardType) => (r === 'cash' ? t('common.egp') : r === 'boost' ? '%' : t('ch.unit.pointsShort'))
  const section = 'flex flex-col gap-4 rounded-2xl border border-primary-text/10 p-4'
  const h3 = 'text-sm font-bold text-primary-text'

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title={t(challenge ? 'ch.modal.editTitle' : 'ch.modal.newTitle')}
      description={challenge ? t('ch.modal.editHelp') : t('ch.modal.newHelp')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton disabled={busy || (tried && !ok)} onClick={() => void save()}>
            {busy && <Loader2 size={14} className="animate-spin" aria-hidden />}
            {t(challenge ? 'common.save' : 'ch.modal.create')}
          </AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <section className={section} aria-label={t('ch.modal.about')}>
          <h3 className={h3}>{t('ch.modal.about')}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label={t('ch.modal.nameAr')} error={err('nameAr')}>
              {({ id }) => <input id={id} className={adminInputClass} maxLength={80} value={form.nameAr} onChange={(e) => set('nameAr', e.target.value)} />}
            </AdminField>
            <AdminField label={t('ch.modal.nameEn')} error={err('nameEn')}>
              {({ id }) => <input id={id} dir="ltr" className={adminInputClass} maxLength={80} value={form.nameEn} onChange={(e) => set('nameEn', e.target.value)} />}
            </AdminField>
            <AdminField label={t('ch.modal.descAr')}>
              {({ id }) => <textarea id={id} className={area} maxLength={300} value={form.descAr} onChange={(e) => set('descAr', e.target.value)} />}
            </AdminField>
            <AdminField label={t('ch.modal.descEn')}>
              {({ id }) => <textarea id={id} dir="ltr" className={area} maxLength={300} value={form.descEn} onChange={(e) => set('descEn', e.target.value)} />}
            </AdminField>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-primary-text">{t('ch.modal.rules')}</span>
            <p className="text-xs text-primary-text/55">{t('ch.modal.rulesHelp')}</p>
            {form.rules.map((r, i) => (
              <div key={i} className="flex items-start gap-2">
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <input aria-label={`${t('ch.modal.rule')} ${i + 1} (ar)`} className={adminInputClass} maxLength={200} value={r.ar} onChange={(e) => set('rules', form.rules.map((x, j) => (j === i ? { ...x, ar: e.target.value } : x)))} />
                  <input aria-label={`${t('ch.modal.rule')} ${i + 1} (en)`} dir="ltr" className={adminInputClass} maxLength={200} value={r.en} onChange={(e) => set('rules', form.rules.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
                  {err(`rule${i}`) && <p className="text-xs text-support-error sm:col-span-2" role="alert">{err(`rule${i}`)}</p>}
                </div>
                <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} onClick={() => set('rules', form.rules.filter((_, j) => j !== i))}>
                  <X size={15} aria-hidden />
                </AdminButton>
              </div>
            ))}
            {form.rules.length < MAX_RULES && (
              <AdminButton variant="ghost" size="sm" className="self-start" onClick={() => set('rules', [...form.rules, { ar: '', en: '' }])}>
                <Plus size={14} aria-hidden /> {t('ch.modal.addRule')}
              </AdminButton>
            )}
          </div>
        </section>

        <section className={section} aria-label={t('ch.modal.goal')}>
          <h3 className={h3}>{t('ch.modal.goal')}</h3>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-primary-text">{t('ch.modal.metric')}</span>
            <div className="self-start"><Segmented<ChMetric>
              value={form.metric}
              onChange={(v) => set('metric', v)}
              label={t('ch.modal.metric')}
              options={([...(['orders', 'sales', 'newCustomers'] as const), ...(challenge?.metric === 'content' ? (['content'] as const) : [])]).map((m) => ({ value: m, label: t(`ch.metric.${m}`) }))}
            /></div>
            <p className="text-xs text-primary-text/55">{t(`ch.metricHelp.${form.metric}`)}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-primary-text">{t('ch.modal.period')}</span>
            <div className="self-start"><Segmented<ChPeriod>
              value={form.period}
              onChange={(v) => set('period', v)}
              label={t('ch.modal.period')}
              options={(['day', 'week', 'month', 'range'] as const).map((p) => ({ value: p, label: t(`ch.periodRepeat.${p}`) }))}
            /></div>
            <p className="text-xs text-primary-text/55">{t(`ch.periodHelp.${form.period}`)}</p>
          </div>
          {form.period === 'range' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminField label={t('ch.modal.startsAt')} error={err('dates')}>
                {({ id }) => <input id={id} type="datetime-local" dir="ltr" className={adminInputClass} value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} />}
              </AdminField>
              <AdminField label={t('ch.modal.endsAt')}>
                {({ id }) => <input id={id} type="datetime-local" dir="ltr" className={adminInputClass} value={form.endsAt} onChange={(e) => set('endsAt', e.target.value)} />}
              </AdminField>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-primary-text">{t('ch.modal.levels')}</span>
            <p className="text-xs text-primary-text/55">{t('ch.modal.levelsHelp')}</p>
            {form.levels.map((l, i) => (
              <div key={i} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-6 text-xs text-primary-text/45 tabular-nums">{i + 1}</span>
                  <div className="w-36">
                    <AdminNumberInput
                      aria-label={`${t('ch.modal.target')} ${i + 1}`}
                      min={1}
                      value={l.target}
                      suffix={unitSuffix}
                      onValueChange={(v) => set('levels', form.levels.map((x, j) => (j === i ? { ...x, target: v } : x)))}
                    />
                  </div>
                  <span className="text-primary-text/40 rtl:-scale-x-100" aria-hidden>→</span>
                  <div className="w-40">
                    <Select
                      value={l.rewardType}
                      aria-label={`${t('ch.modal.rewardType')} ${i + 1}`}
                      onValueChange={(v) => set('levels', form.levels.map((x, j) => (j === i ? { ...x, rewardType: v as ChRewardType } : x)))}
                      options={(['cash', 'boost', 'points'] as const).map((r) => ({ value: r, label: t(`ch.rewardType.${r}`) }))}
                    />
                  </div>
                  <div className="w-36">
                    <AdminNumberInput
                      aria-label={`${t('ch.modal.rewardValue')} ${i + 1}`}
                      min={0}
                      max={l.rewardType === 'boost' ? 50 : undefined}
                      value={l.value}
                      suffix={rewardSuffix(l.rewardType)}
                      onValueChange={(v) => set('levels', form.levels.map((x, j) => (j === i ? { ...x, value: v } : x)))}
                    />
                  </div>
                  {form.levels.length > 1 && (
                    <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} onClick={() => set('levels', form.levels.filter((_, j) => j !== i))}>
                      <X size={15} aria-hidden />
                    </AdminButton>
                  )}
                </div>
                {(err(`target${i}`) || err(`value${i}`)) && (
                  <p className="ps-8 text-xs text-support-error" role="alert">{err(`target${i}`) ?? err(`value${i}`)}</p>
                )}
              </div>
            ))}
            {form.levels.length < MAX_LEVELS && (
              <AdminButton variant="ghost" size="sm" className="self-start" onClick={() => set('levels', [...form.levels, { target: '', rewardType: 'cash', value: '' }])}>
                <Plus size={14} aria-hidden /> {t('ch.modal.addLevel')}
              </AdminButton>
            )}
          </div>
        </section>

        <section className={section} aria-label={t('ch.modal.who')}>
          <h3 className={h3}>{t('ch.modal.who')}</h3>
          <div className="self-start"><Segmented<'all' | 'some'>
            value={form.audience}
            onChange={(v) => set('audience', v)}
            label={t('ch.modal.who')}
            options={[{ value: 'all', label: t('ch.modal.audienceAll') }, { value: 'some', label: t('ch.modal.audienceSome') }]}
          /></div>
          <p className="text-xs text-primary-text/55">{t(form.audience === 'all' ? 'ch.modal.audienceAllHelp' : 'ch.modal.audienceSomeHelp')}</p>
          {form.audience === 'some' && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                {form.partners.map((p) => (
                  <button key={p._id} type="button" title={t('common.remove')} onClick={() => set('partners', form.partners.filter((x) => x._id !== p._id))} className="inline-flex items-center gap-1.5 rounded-full border border-primary-text/10 bg-primary-text/[0.05] px-3 py-1 text-sm hover:border-support-error/40">
                    {p.name} <span aria-hidden className="text-primary-text/40">×</span>
                  </button>
                ))}
              </div>
              <input value={find} onChange={(e) => setFind(e.target.value)} placeholder={t('ch.modal.findPartner')} aria-label={t('ch.modal.findPartner')} className={adminInputClass} />
              {found.filter((f) => !form.partners.some((p) => p._id === f._id)).map((f) => (
                <button key={f._id} type="button" className="flex items-center justify-between rounded-xl border border-primary-text/10 px-3 py-2 text-start text-sm hover:border-accent/40 hover:bg-accent/5" onClick={() => { set('partners', [...form.partners, f]); setFind('') }}>
                  <span>{f.name}</span>
                  <span dir="ltr" className="text-xs text-primary-text/50">{f.code}</span>
                </button>
              ))}
              {err('partners') && <p className="text-xs text-support-error" role="alert">{err('partners')}</p>}
            </div>
          )}
          <AdminSwitch checked={form.isActive} onChange={(v) => set('isActive', v)} label={t('ch.modal.active')} description={t(form.isActive ? 'ch.modal.activeHelp' : 'ch.modal.pausedHelp')} />
        </section>
      </div>
    </Dialog>
  )
}
