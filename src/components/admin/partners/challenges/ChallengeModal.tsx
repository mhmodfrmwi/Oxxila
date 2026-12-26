// Create, edit or copy a challenge: a ready idea first, the numbers, and beside them what the partner sees and what it can cost.
import { ChevronDown, Loader2, Lock, Plus, X } from 'lucide-react'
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
import { METRIC_ICON } from '../../../partners/challengeLook'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { IconTile, Segmented } from '../hub/kit'
import { FromGroup } from '../groups/FromGroup'
import { errMsg } from '../hub/hooks'
import { IDEAS, type ChIdea } from './ideas'
import { useAdminPermissions } from '../../../../hooks/useAdminPermissions'
import { parseBudget } from '../work/helpers'
import { NoBudgetNote } from '../work/NoBudgetNote'
import { useChLabels } from './labels'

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
  /** '' = no limit. */
  budgetCash: string
  budgetPoints: string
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
    budgetCash: '',
    budgetPoints: '',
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
    isActive: c.isActive || c.status === 'waiting',
    budgetCash: c.budget?.cash != null ? String(c.budget.cash) : '',
    budgetPoints: c.budget?.points != null ? String(c.budget.points) : '',
  }
}

const fromIdea = (i: ChIdea): Form => ({
  ...emptyForm(),
  nameAr: i.nameAr,
  nameEn: i.nameEn,
  descAr: i.descAr,
  descEn: i.descEn,
  period: i.period,
  metric: i.metric,
  levels: i.levels.map((l) => ({ target: String(l.target), rewardType: l.rewardType, value: String(l.value) })),
})

export function ChallengeModal({
  open,
  challenge: source,
  copy = false,
  activePartners,
  onCopy,
  onClose,
  onSaved,
}: {
  open: boolean
  /** null = create. */
  challenge: ChListItem | null
  /** Start a new one from `challenge`. */
  copy?: boolean
  activePartners?: number
  /** Offered when someone already won, so what it counts can no longer change. */
  onCopy?: () => void
  onClose: () => void
  onSaved: () => void
}) {
  const { t, i18n, unit, reward, money, num } = useChLabels()
  const { can } = useAdminPermissions()
  const canApprove = can('partnerPayouts', 'update')
  const challenge = copy ? null : source
  const locked = (challenge?.totals.awards ?? 0) > 0
  const toast = useToast()
  const [form, setForm] = useState<Form>(emptyForm)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const [find, setFind] = useState('')
  const [idea, setIdea] = useState<string | null>(null)
  const [more, setMore] = useState(false)
  const [found, setFound] = useState<{ _id: string; name: string; code: string }[]>([])

  useEffect(() => {
    if (!open) return
    const base = source ? fromChallenge(source) : emptyForm()
    // A copy of a dated one needs new dates, and starts paused so nobody sees it half ready.
    setForm(copy ? { ...base, startsAt: '', endsAt: '', isActive: false } : base)
    setTried(false)
    setFind('')
    setIdea(null)
    setMore(false)
  }, [open, source, copy])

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
    if (form.nameEn.trim() && !nm(form.nameEn)) e.nameEn = t('ch.modal.errName')
    form.rules.forEach((r, i) => {
      if (!r.ar.trim()) e[`rule${i}`] = t('ch.modal.errRule')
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
    if (parseBudget(form.budgetCash) === undefined) e.budgetCash = t('work.budget.bad')
    if (parseBudget(form.budgetPoints) === undefined) e.budgetPoints = t('work.budget.bad')
    if (form.audience === 'some' && form.partners.length === 0) e.partners = t('ch.modal.errPartners')
    const targets = form.levels.map((l) => Number(l.target))
    form.levels.forEach((l, i) => {
      if (l.target !== '' && targets.indexOf(Number(l.target)) !== i) e[`target${i}`] = t('ch.modal.errSameTarget')
    })
    return e
  }, [form, t])
  const ok = Object.keys(errors).length === 0
  const err = (k: string) => (tried ? errors[k] : undefined)

  async function save() {
    setTried(true)
    if (!ok) {
      if (Object.keys(errors).some((k) => k === 'nameEn' || k.startsWith('rule'))) setMore(true)
      return
    }
    const body: ChPayload = {
      nameAr: form.nameAr.trim(),
      nameEn: form.nameEn.trim() || form.nameAr.trim(),
      descAr: form.descAr.trim(),
      descEn: form.descEn.trim(),
      rules: form.rules.map((r) => ({ ar: r.ar.trim(), en: r.en.trim() || r.ar.trim() })),
      period: form.period,
      metric: form.metric,
      levels: form.levels.map((l) => ({ target: Number(l.target), rewardType: l.rewardType, value: Number(l.value) })).sort((a, b) => a.target - b.target),
      audience: form.audience,
      ...(form.audience === 'some' ? { partners: form.partners.map((p) => p._id) } : { partners: [] }),
      ...(form.period === 'range' ? { startsAt: new Date(form.startsAt).toISOString(), endsAt: new Date(form.endsAt).toISOString() } : {}),
      isActive: form.isActive,
      ...(canApprove ? { budget: { cash: parseBudget(form.budgetCash) ?? null, points: parseBudget(form.budgetPoints) ?? null } } : {}),
    }
    setBusy(true)
    try {
      const saved = challenge ? await updateChallenge(challenge._id, body) : await createChallenge(body)
      const asked = saved.data?.approval?.state === 'waiting'
      toast.success(t(asked ? 'work.toast.asked' : challenge ? 'ch.modal.savedEdit' : 'ch.modal.savedNew'))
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
  const h3 = 'text-sm font-bold text-primary-text'
  const setLevel = (i: number, patch: Partial<LevelForm>) => set('levels', form.levels.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const metrics = (['orders', 'sales', 'newCustomers', 'content'] as const).map((m) => ({ value: m, label: t(`ch.metric.${m}`) }))
  const periods = (['day', 'week', 'month', 'range'] as const).map((p) => ({ value: p, label: t(`ch.periodRepeat.${p}`) }))

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title={t(challenge ? 'ch.modal.editTitle' : copy ? 'ch.modal.copyTitle' : 'ch.modal.newTitle')}
      description={t(challenge ? 'ch.modal.editHelp' : copy ? 'ch.modal.copyHelp' : 'ch.modal.newHelp')}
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
      <div className="flex flex-col gap-5">
        {!source && (
          <div role="group" aria-label={t('ch.modal.ideas')} className="flex flex-col gap-2">
            <span className="text-sm text-secondary-text">{t('ch.modal.ideas')}</span>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {IDEAS.map((i) => {
                const Icon = METRIC_ICON[i.metric]
                return (
                  <button
                    key={i.key}
                    type="button"
                    aria-pressed={idea === i.key}
                    onClick={() => { setForm(fromIdea(i)); setIdea(i.key); setTried(false) }}
                    className={cn('flex flex-col items-start gap-1.5 rounded-2xl border px-3 py-2.5 text-start text-sm font-medium text-primary-text', focusRingClasses, idea === i.key ? 'border-accent bg-accent/[0.07]' : 'border-primary-text/12 hover:border-accent/40')}
                  >
                    <Icon size={17} aria-hidden className="text-accent" />
                    {i18n.language === 'ar' ? i.nameAr : i.nameEn}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="flex min-w-0 flex-col gap-5">
            <AdminField label={t('ch.modal.nameShown')} error={err('nameAr')}>
              {({ id }) => <input id={id} className={adminInputClass} maxLength={80} value={form.nameAr} onChange={(e) => set('nameAr', e.target.value)} />}
            </AdminField>

            {locked ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-primary-text/[0.04] px-4 py-3 text-sm">
                <Lock size={15} aria-hidden className="text-secondary-text" />
                <b className="font-medium text-primary-text">{t(`ch.metric.${form.metric}`)} · {t(`ch.periodRepeat.${form.period}`)}</b>
                <span className="basis-full text-xs text-secondary-text">{t('ch.modal.lockedHelp')}</span>
                {onCopy && <AdminButton variant="secondary" size="sm" onClick={onCopy}>{t('ch.manage.copy')}</AdminButton>}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <AdminField label={t('ch.modal.metric')} help={t(`ch.metricHelp.${form.metric}`)}>
                  {() => <Select value={form.metric} aria-label={t('ch.modal.metric')} onValueChange={(v) => set('metric', v as ChMetric)} options={metrics} />}
                </AdminField>
                <AdminField label={t('ch.modal.period')} help={t(`ch.periodHelp.${form.period}`)}>
                  {() => <Select value={form.period} aria-label={t('ch.modal.period')} onValueChange={(v) => set('period', v as ChPeriod)} options={periods} />}
                </AdminField>
              </div>
            )}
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

            <section className="flex flex-col gap-2.5" aria-label={t('ch.modal.goal')}>
              <h3 className={h3}>{t('ch.modal.goal')}</h3>
              {form.levels.map((l, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_36px]">
                    <div className="max-sm:col-span-3">
                      <AdminNumberInput aria-label={`${t('ch.modal.target')} ${i + 1}`} placeholder={t('ch.modal.target')} min={1} value={l.target} suffix={unitSuffix} onValueChange={(v) => setLevel(i, { target: v })} />
                    </div>
                    <Select
                      value={l.rewardType}
                      aria-label={`${t('ch.modal.rewardType')} ${i + 1}`}
                      onValueChange={(v) => setLevel(i, { rewardType: v as ChRewardType })}
                      options={(['points', 'cash', 'boost'] as const).map((x) => ({ value: x, label: t(`ch.rewardType.${x}`) }))}
                    />
                    <AdminNumberInput aria-label={`${t('ch.modal.rewardValue')} ${i + 1}`} placeholder={t('ch.modal.rewardValue')} min={0} max={l.rewardType === 'boost' ? 50 : undefined} value={l.value} suffix={rewardSuffix(l.rewardType)} onValueChange={(v) => setLevel(i, { value: v })} />
                    {form.levels.length > 1 && (
                      <button type="button" aria-label={`${t('common.remove')} ${i + 1}`} title={t('common.remove')} onClick={() => set('levels', form.levels.filter((_, j) => j !== i))} className={cn('flex size-9 items-center justify-center rounded-lg text-secondary-text hover:bg-primary-text/[0.06]', focusRingClasses)}>
                        <X size={15} aria-hidden />
                      </button>
                    )}
                  </div>
                  {(err(`target${i}`) || err(`value${i}`)) && <p className="text-xs text-support-error" role="alert">{err(`target${i}`) ?? err(`value${i}`)}</p>}
                </div>
              ))}
              {form.levels.length < MAX_LEVELS && (
                <div className="flex flex-wrap items-center gap-x-2">
                  <AdminButton variant="ghost" size="sm" onClick={() => set('levels', [...form.levels, { target: '', rewardType: form.levels[form.levels.length - 1]?.rewardType ?? 'points', value: '' }])}>
                    <Plus size={14} aria-hidden /> {t('ch.modal.addLevel')}
                  </AdminButton>
                  <span className="text-xs text-secondary-text">{t('ch.modal.levelsHelp')}</span>
                </div>
              )}
            </section>

            {canApprove && form.levels.some((l) => l.rewardType !== 'boost') && (
              <section className="flex flex-col gap-2.5" aria-label={t('work.budget.heading')}>
                <h3 className={h3}>{t('work.budget.heading')}</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {(['cash', 'points'] as const).filter((k) => form.levels.some((l) => l.rewardType === k)).map((k) => {
                    const field = k === 'cash' ? 'budgetCash' : 'budgetPoints'
                    return (
                      <AdminField key={k} label={t(`work.budget.${k}`)} error={err(field)}>
                        {({ id }) => <AdminNumberInput id={id} min={0} placeholder={t('work.budget.none')} value={form[field]} suffix={t(`work.budget.unit_${k}`)} onValueChange={(v) => set(field, v)} />}
                      </AdminField>
                    )
                  })}
                </div>
                {(['cash', 'points'] as const).some((k) => form.levels.some((l) => l.rewardType === k) && form[k === 'cash' ? 'budgetCash' : 'budgetPoints'].trim() === '') && <NoBudgetNote />}
                <p className="text-xs text-secondary-text">{t('work.budget.challengeHelp')}</p>
              </section>
            )}

            <section className="flex flex-col gap-2.5" aria-label={t('ch.modal.who')}>
              <h3 className={h3}>{t('ch.modal.who')}</h3>
              <div className="self-start"><Segmented<'all' | 'some'>
                value={form.audience}
                onChange={(v) => set('audience', v)}
                label={t('ch.modal.who')}
                options={[{ value: 'all', label: t('ch.modal.audienceAll') }, { value: 'some', label: t('ch.modal.audienceSome') }]}
              /></div>
              {form.audience === 'some' && (
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    {form.partners.map((p) => (
                      <button key={p._id} type="button" title={t('common.remove')} onClick={() => set('partners', form.partners.filter((x) => x._id !== p._id))} className="inline-flex items-center gap-1.5 rounded-full border border-primary-text/15 px-3 py-1 text-sm text-primary-text hover:border-support-error/40">
                        {p.name} <X size={13} aria-hidden className="text-secondary-text" />
                      </button>
                    ))}
                  </div>
                  <FromGroup onAdd={(people) => set('partners', [...form.partners, ...people.filter((p) => !form.partners.some((x) => x._id === p._id)).map(({ _id, name, code }) => ({ _id, name, code }))])} />
                  <input value={find} onChange={(e) => setFind(e.target.value)} placeholder={t('ch.modal.findPartner')} aria-label={t('ch.modal.findPartner')} className={adminInputClass} />
                  {found.filter((f) => !form.partners.some((p) => p._id === f._id)).map((f) => (
                    <button key={f._id} type="button" className="flex items-center justify-between rounded-xl border border-primary-text/10 px-3 py-2 text-start text-sm hover:border-accent/40 hover:bg-accent/5" onClick={() => { set('partners', [...form.partners, f]); setFind('') }}>
                      <span>{f.name}</span>
                      <span dir="ltr" className="text-xs text-secondary-text">{f.code}</span>
                    </button>
                  ))}
                  {err('partners') && <p className="text-xs text-support-error" role="alert">{err('partners')}</p>}
                </div>
              )}
              <AdminSwitch checked={form.isActive} onChange={(v) => set('isActive', v)} label={t('ch.modal.active')} description={t(form.isActive ? (canApprove ? 'ch.modal.activeHelp' : 'ch.modal.askHelp') : 'ch.modal.pausedHelp')} />
            </section>

            <section className="flex flex-col gap-4 border-t border-primary-text/10 pt-3">
              <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className={cn('flex items-center justify-between gap-3 rounded-lg py-1.5 text-start text-sm font-medium text-primary-text', focusRingClasses)}>
                {t('ch.modal.more')}
                <ChevronDown size={17} aria-hidden className={cn('text-secondary-text transition-transform', more && 'rotate-180')} />
              </button>
              {more && (
                <>
                  <AdminField label={t('ch.modal.nameEn')} help={t('ch.modal.nameEnHelp')} error={err('nameEn')}>
                    {({ id }) => <input id={id} dir="ltr" className={adminInputClass} maxLength={80} value={form.nameEn} onChange={(e) => set('nameEn', e.target.value)} />}
                  </AdminField>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <AdminField label={t('ch.modal.descAr')}>
                      {({ id }) => <textarea id={id} className={area} maxLength={300} value={form.descAr} onChange={(e) => set('descAr', e.target.value)} />}
                    </AdminField>
                    <AdminField label={t('ch.modal.descEn')}>
                      {({ id }) => <textarea id={id} dir="ltr" className={area} maxLength={300} value={form.descEn} onChange={(e) => set('descEn', e.target.value)} />}
                    </AdminField>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-primary-text">{t('ch.modal.rules')}</span>
                    <p className="text-xs text-secondary-text">{t('ch.modal.rulesHelp')}</p>
                    {form.rules.map((r, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <div className="grid flex-1 gap-2 sm:grid-cols-2">
                          <input aria-label={`${t('ch.modal.rule')} ${i + 1} (ar)`} placeholder={t('ch.modal.ruleAr')} className={adminInputClass} maxLength={200} value={r.ar} onChange={(e) => set('rules', form.rules.map((x, j) => (j === i ? { ...x, ar: e.target.value } : x)))} />
                          <input aria-label={`${t('ch.modal.rule')} ${i + 1} (en)`} placeholder={t('ch.modal.ruleEn')} dir="ltr" className={adminInputClass} maxLength={200} value={r.en} onChange={(e) => set('rules', form.rules.map((x, j) => (j === i ? { ...x, en: e.target.value } : x)))} />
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
                </>
              )}
            </section>
          </div>

          <Preview form={form} people={form.audience === 'some' ? form.partners.length : activePartners} unit={unit} reward={reward} money={money} num={num} t={t} />
        </div>
      </div>
    </Dialog>
  )
}

type Labels = Pick<ReturnType<typeof useChLabels>, 't' | 'unit' | 'reward' | 'money' | 'num'>

/** The card as the partner sees it, and what one round costs when everyone reaches every step. */
function Preview({ form, people, t, unit, reward, money, num }: { form: Form; people?: number } & Labels) {
  const Icon = METRIC_ICON[form.metric]
  const levels = form.levels.filter((l) => Number(l.target) >= 1 && Number(l.value) > 0).map((l) => ({ target: Number(l.target), rewardType: l.rewardType, value: Number(l.value) })).sort((a, b) => a.target - b.target)
  const sum = (type: ChRewardType) => levels.filter((l) => l.rewardType === type).reduce((n, l) => n + l.value, 0) * (people ?? 0)
  const cash = sum('cash')
  const points = sum('points')
  const cost = [cash ? money(cash) : null, points ? t('ch.reward.points', { value: num(points) }) : null].filter(Boolean)
  const boost = levels.some((l) => l.rewardType === 'boost')
  return (
    <aside className="flex flex-col gap-3 rounded-2xl bg-primary-text/[0.04] p-4 lg:sticky lg:top-0">
      <span className="text-xs text-secondary-text">{t('ch.modal.preview')}</span>
      <div className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-sm">
        <div className="flex items-start gap-2.5">
          <IconTile tone="accent"><Icon size={17} /></IconTile>
          <div className="min-w-0">
            <b className="block text-sm leading-6 font-semibold break-words text-primary-text">{form.nameAr.trim() || t('ch.modal.nameEmpty')}</b>
            <span className="text-xs text-secondary-text">{t(`ch.periodRepeat.${form.period}`)}</span>
          </div>
        </div>
        <span className="h-1.5 rounded-full bg-primary-text/10" aria-hidden />
        {levels.length ? (
          <ul className="flex flex-col gap-1.5 text-sm">
            {levels.map((l) => (
              <li key={l.target} className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-secondary-text">{unit(form.metric, l.target)}</span>
                <b className="font-medium text-support-success">{reward(l)}</b>
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-xs text-secondary-text">{t('ch.modal.previewEmpty')}</span>
        )}
      </div>
      {people !== undefined && levels.length > 0 && (cost.length > 0 || boost) && (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-secondary-text">{t('ch.modal.cost', { count: people, n: num(people) })}</span>
          {cost.map((c) => <b key={c} className="text-lg leading-7 font-semibold text-primary-text">{c}</b>)}
          {boost && <span className="text-xs text-secondary-text">{t('ch.modal.costBoost')}</span>}
          <span className="text-xs text-secondary-text">{t(`ch.modal.costPer.${form.period}`)}</span>
        </div>
      )}
    </aside>
  )
}
