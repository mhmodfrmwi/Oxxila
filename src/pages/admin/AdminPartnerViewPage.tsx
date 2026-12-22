// src/pages/admin/AdminPartnerViewPage.tsx — "what they see": who gets each tab, what each partner type sees, exceptions.
import { Gift, Loader2, Megaphone, PackageCheck, Search, Trophy, TrendingUp, X, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { bulkViewChange, getPartnerDirectory, getViewSettings, saveViewSettings, setPartnerView, type BulkBody } from '../../api/partnerAdmin'
import { AdminPageHeader, ErrorBlock, LoadingBlock, PartnerLink, Pill, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { TAB_KEYS, errMsg, useApi, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { Dialog } from '../../components/admin/ui/Dialog'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { FeatureState, PartnerTabKey, ViewSettings, ViewTemplate } from '../../types/partnerAdmin'

type Who = { _id: string; name: string; code: string }
type Form = Pick<ViewSettings, 'features' | 'templates' | 'defaultView' | 'pilot'>

const ICONS: Record<PartnerTabKey, LucideIcon> = { campaigns: Megaphone, challenges: Trophy, pr: Gift, deliveries: PackageCheck, levels: TrendingUp }
const TEMPLATES: ViewTemplate[] = ['full', 'sales']

const pick = (d: ViewSettings): Form => ({ features: d.features, templates: d.templates, defaultView: d.defaultView, pilot: d.pilot })

/** Adds partners to the shared pilot list: search by name, email or phone. */
function PilotPicker({ pilot, onAdd, onRemove, canEdit }: { pilot: Who[]; onAdd: (p: Who) => void; onRemove: (id: string) => void; canEdit: boolean }) {
  const { t } = usePT()
  const [find, setFind] = useState('')
  const [found, setFound] = useState<Who[]>([])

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

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-primary-text/10 bg-primary-text/[0.03] p-3">
      <ul className="flex flex-wrap gap-2">
        {pilot.length === 0 && <li className="text-sm text-primary-text/70">{t('view.pilotEmpty')}</li>}
        {pilot.map((p) => (
          <li key={p._id} className="inline-flex items-center gap-1.5 rounded-full border border-primary-text/10 bg-primary-text/[0.04] py-1 ps-3 pe-1.5 text-sm">
            <PartnerLink id={p._id} name={p.name} className="text-sm" />
            <span dir="ltr" className="text-xs text-primary-text/70">{p.code}</span>
            {canEdit && (
              <button type="button" aria-label={t('common.remove')} className="rounded-full p-1 text-primary-text/70 hover:bg-support-error/10 hover:text-support-error" onClick={() => onRemove(p._id)}>
                <X size={13} aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <div className="flex flex-col gap-2">
          <span className="relative">
            <Search size={15} aria-hidden className="pointer-events-none absolute inset-y-0 start-3 my-auto text-primary-text/40" />
            <input value={find} onChange={(e) => setFind(e.target.value)} placeholder={t('view.pilotSearch')} aria-label={t('view.pilotSearch')} className={cn(adminInputClass, 'ps-9')} />
          </span>
          {found.filter((f) => !pilot.some((p) => p._id === f._id)).map((f) => (
            <button key={f._id} type="button" className="flex items-center justify-between rounded-xl border border-primary-text/10 px-3 py-2 text-start text-sm hover:border-accent/40 hover:bg-accent/5" onClick={() => { onAdd(f); setFind('') }}>
              <span>{f.name}</span>
              <span dir="ltr" className="text-xs text-primary-text/70">{f.code}</span>
            </button>
          ))}
        </div>
      )}
      <p className="text-xs text-primary-text/70">{t('view.pilotShared')}</p>
    </div>
  )
}

export function AdminPartnerViewPage() {
  const { t } = usePT()
  const toast = useToast()
  const num = useNumFmt()
  const { can } = useAdminPermissions()
  const canEdit = can('partners', 'update')
  const { data, error, reload } = useApi(() => getViewSettings(), [])
  const [form, setForm] = useState<Form | null>(null)
  const [orig, setOrig] = useState<Form | null>(null)
  const [meta, setMeta] = useState<{ counts: ViewSettings['counts']; customList: Who[] } | null>(null)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState<string | null>(null)
  // bulk
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulk, setBulk] = useState<{ scope: 'all' | 'view'; from: ViewTemplate; view: ViewTemplate; resetTabs: boolean }>({ scope: 'view', from: 'full', view: 'sales', resetTabs: false })
  const [who, setWho] = useState<{ count: number; list: Who[] } | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)

  useEffect(() => {
    if (!data) return
    setForm(pick(data))
    setOrig(pick(data))
    setMeta({ counts: data.counts, customList: data.customList ?? [] })
  }, [data])

  const changes = useMemo(() => {
    if (!form || !orig) return []
    const out: string[] = []
    for (const k of TAB_KEYS) {
      if (form.features[k] !== orig.features[k]) out.push(t('view.change.feature', { tab: t(`tabs.${k}`), state: t(`view.states.${form.features[k]}`) }))
    }
    for (const tpl of TEMPLATES) {
      for (const k of TAB_KEYS) {
        if (form.templates[tpl][k] !== orig.templates[tpl][k]) out.push(t(form.templates[tpl][k] ? 'view.change.tabOn' : 'view.change.tabOff', { type: t(`view.templates.${tpl}`), tab: t(`tabs.${k}`) }))
      }
    }
    if (form.defaultView !== orig.defaultView) out.push(t('view.change.default', { type: t(`view.templates.${form.defaultView}`) }))
    const added = form.pilot.filter((p) => !orig.pilot.some((o) => o._id === p._id))
    const removed = orig.pilot.filter((o) => !form.pilot.some((p) => p._id === o._id))
    if (added.length) out.push(t('view.change.pilotAdd', { names: added.map((p) => p.name).join('، ') }))
    if (removed.length) out.push(t('view.change.pilotRemove', { names: removed.map((p) => p.name).join('، ') }))
    return out
  }, [form, orig, t])

  if (error && !form) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!form || !orig || !meta) return <LoadingBlock />

  const setFeature = (k: PartnerTabKey, v: FeatureState) => setForm({ ...form, features: { ...form.features, [k]: v } })
  const setTpl = (tpl: ViewTemplate, k: PartnerTabKey, v: boolean) => setForm({ ...form, templates: { ...form.templates, [tpl]: { ...form.templates[tpl], [k]: v } } })
  const dirty = changes.length > 0

  async function save() {
    if (!form) return
    setSaving(true)
    try {
      const r = await saveViewSettings({ features: form.features, templates: form.templates, defaultView: form.defaultView, pilotPartners: form.pilot.map((p) => p._id) })
      if (r.data) {
        setForm(pick(r.data))
        setOrig(pick(r.data))
        setMeta({ counts: r.data.counts, customList: r.data.customList ?? [] })
      }
      toast.success(t('common.saved'))
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setSaving(false)
    }
  }

  /** Counts and exceptions change on their own (bulk, reset), so refresh them without touching unsaved edits. */
  async function refreshMeta() {
    try {
      const r = await getViewSettings()
      if (r.data) setMeta({ counts: r.data.counts, customList: r.data.customList ?? [] })
    } catch {
      /* the numbers stay as they were */
    }
  }

  async function resetOne(p: Who) {
    setResetting(p._id)
    try {
      await setPartnerView(p._id, { resetTabs: true })
      toast.success(t('view.exceptions.done', { name: p.name }))
      await refreshMeta()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setResetting(null)
    }
  }

  const bulkBody = (dryRun: boolean): BulkBody => ({ scope: bulk.scope, ...(bulk.scope === 'view' ? { from: bulk.from } : {}), view: bulk.view, resetTabs: bulk.resetTabs, dryRun })

  async function previewBulk() {
    setBulkBusy(true)
    try {
      const r = await bulkViewChange(bulkBody(true))
      setWho({ count: r.data?.count ?? 0, list: r.data?.list ?? [] })
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBulkBusy(false)
    }
  }
  async function applyBulk() {
    setBulkBusy(true)
    try {
      const r = await bulkViewChange(bulkBody(false))
      toast.success(t('view.bulkDone', { count: r.data?.changed ?? 0 }))
      setWho(null)
      setBulkOpen(false)
      await refreshMeta()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBulkBusy(false)
    }
  }
  const closeBulk = () => {
    setBulkOpen(false)
    setWho(null)
  }

  const stateOptions = (['closed', 'pilot', 'all'] as const).map((st) => ({ value: st, label: st === 'pilot' ? `${t('view.states.pilot')} · ${num(form.pilot.length)}` : t(`view.states.${st}`) }))
  const tplOptions = TEMPLATES.map((v) => ({ value: v, label: t(`view.templates.${v}`) }))

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('view.title')} subtitle={t('view.subtitle')} />

      {/* 1 — who gets each tab */}
      <SectionCard title={<StepTitle n={1} text={t('view.step1')} />} subtitle={t('view.step1Hint')}>
        <ul className="flex flex-col divide-y divide-primary-text/10">
          {TAB_KEYS.map((k) => {
            const Icon = ICONS[k]
            const state = form.features[k]
            const closed = state === 'closed'
            return (
              <li key={k} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className={cn('flex min-w-0 items-start gap-3', closed && 'opacity-60')}>
                    <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Icon size={18} aria-hidden /></span>
                    <div className="min-w-0">
                      <p className="font-semibold text-primary-text">{t(`tabs.${k}`)}</p>
                      <p className="text-xs text-primary-text/70">{closed ? t('view.closedRow') : t(`view.feat.${k}`)}</p>
                    </div>
                  </div>
                  <Segmented<FeatureState> value={state} disabled={!canEdit} onChange={(v) => setFeature(k, v)} label={t(`tabs.${k}`)} options={stateOptions} />
                </div>
                {state === 'pilot' && (
                  <PilotPicker
                    pilot={form.pilot}
                    canEdit={canEdit}
                    onAdd={(p) => setForm({ ...form, pilot: [...form.pilot, p] })}
                    onRemove={(id) => setForm({ ...form, pilot: form.pilot.filter((x) => x._id !== id) })}
                  />
                )}
              </li>
            )
          })}
        </ul>
      </SectionCard>

      {/* 2 — what each partner type sees */}
      <SectionCard title={<StepTitle n={2} text={t('view.step2')} />} subtitle={t('view.step2Hint')}>
        <div className="grid gap-4 md:grid-cols-2">
          {TEMPLATES.map((tpl) => {
            const isDefault = form.defaultView === tpl
            return (
              <div key={tpl} className={cn('flex flex-col gap-3 rounded-2xl border p-4', isDefault ? 'border-accent bg-accent/[0.04]' : 'border-primary-text/10')}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-primary-text">{t(`view.templates.${tpl}`)}</h3>
                    <p className="text-xs text-primary-text/70">{t(`view.templateHelp.${tpl}`)}</p>
                  </div>
                  <span className="text-xs text-primary-text/70">{t('view.partnersCount', { count: meta.counts[tpl] })}</span>
                </div>
                <ul className="flex flex-col gap-2 text-sm">
                  {(['home', 'money', 'account'] as const).map((a) => (
                    <li key={a}>
                      <label className="flex items-center gap-2 text-primary-text/60">
                        <input type="checkbox" checked disabled className="size-4 accent-accent" />
                        {t(`view.always_${a}`)} <span className="text-xs">{t('view.alwaysTag')}</span>
                      </label>
                    </li>
                  ))}
                  {TAB_KEYS.map((k) => {
                    const closed = form.features[k] === 'closed'
                    return (
                      <li key={k}>
                        <label className={cn('flex items-center gap-2', closed ? 'text-primary-text/50' : 'cursor-pointer text-primary-text')}>
                          <input
                            type="checkbox"
                            className="size-4 accent-accent"
                            checked={!closed && form.templates[tpl][k]}
                            disabled={!canEdit || closed}
                            onChange={(e) => setTpl(tpl, k, e.target.checked)}
                          />
                          {t(`tabs.${k}`)}
                          {closed && <span className="text-xs">{t('view.closedTag')}</span>}
                        </label>
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-auto border-t border-primary-text/10 pt-3 text-sm">
                  {isDefault ? (
                    <Pill tone="accent">{t('view.defaultBadge')}</Pill>
                  ) : canEdit ? (
                    <button type="button" className="font-medium text-accent hover:underline" onClick={() => setForm({ ...form, defaultView: tpl })}>{t('view.makeDefault')}</button>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
        <p className="text-xs text-primary-text/70">{t('view.closedWins')}</p>
      </SectionCard>

      {/* 3 — exceptions */}
      <SectionCard
        title={<StepTitle n={3} text={t('view.step3')} />}
        subtitle={t('view.step3Hint')}
        actions={canEdit ? <AdminButton variant="secondary" size="sm" onClick={() => setBulkOpen(true)}>{t('view.bulkOpen')}</AdminButton> : undefined}
      >
        {meta.counts.custom === 0 ? (
          <p className="text-sm text-primary-text/70">{t('view.exceptions.none')}</p>
        ) : (
          <>
            <p className="text-sm font-medium text-primary-text">{t('view.exceptions.count', { count: meta.counts.custom })}</p>
            <ul className="flex flex-col divide-y divide-primary-text/10">
              {meta.customList.map((p) => (
                <li key={p._id} className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  <span className="flex min-w-0 items-center gap-2">
                    <PartnerLink id={p._id} name={p.name} className="text-sm" />
                    <span dir="ltr" className="text-xs text-primary-text/70">{p.code}</span>
                  </span>
                  {canEdit && (
                    <AdminButton variant="secondary" size="sm" disabled={resetting === p._id} onClick={() => void resetOne(p)}>
                      {resetting === p._id && <Loader2 size={14} className="animate-spin" aria-hidden />}
                      {t('view.exceptions.reset')}
                    </AdminButton>
                  )}
                </li>
              ))}
            </ul>
            {meta.counts.custom > meta.customList.length && <p className="text-xs text-primary-text/70">{t('levels.more', { count: meta.counts.custom - meta.customList.length })}</p>}
          </>
        )}
      </SectionCard>

      {/* sticky save bar */}
      {canEdit && dirty && (
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-secondary-bg/95 p-3 shadow-lg backdrop-blur" role="region" aria-label={t('view.saveBar')}>
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold text-primary-text">{t('view.unsaved', { count: changes.length })}</p>
            <ul className="mt-1 list-disc ps-5 text-xs text-primary-text/70">
              {changes.slice(0, 4).map((c) => <li key={c}>{c}</li>)}
              {changes.length > 4 && <li>{t('levels.more', { count: changes.length - 4 })}</li>}
            </ul>
          </div>
          <div className="flex gap-2">
            <AdminButton variant="secondary" disabled={saving} onClick={() => setForm(orig)}>{t('view.revert')}</AdminButton>
            <AdminButton disabled={saving} onClick={() => void save()}>
              {saving && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {t('common.save')}
            </AdminButton>
          </div>
        </div>
      )}

      <Dialog
        open={bulkOpen}
        onClose={closeBulk}
        size="lg"
        title={t('view.bulkTitle')}
        description={t('view.bulkHint')}
        footer={
          <>
            <AdminButton variant="secondary" onClick={closeBulk}>{t('common.cancel')}</AdminButton>
            {who ? (
              <AdminButton disabled={bulkBusy || !who.count} onClick={() => void applyBulk()}>
                {bulkBusy && <Loader2 size={14} className="animate-spin" aria-hidden />}
                {t('view.bulkApply')}
              </AdminButton>
            ) : (
              <AdminButton disabled={bulkBusy} onClick={() => void previewBulk()}>
                {bulkBusy && <Loader2 size={14} className="animate-spin" aria-hidden />}
                {t('view.bulkPreview')}
              </AdminButton>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-4 text-sm">
          <div className="flex flex-col gap-2">
            <span className="text-primary-text/70">{t('view.bulkWho')}</span>
            <div className="flex flex-wrap items-center gap-2">
              <Segmented<'all' | 'view'> value={bulk.scope} onChange={(v) => { setBulk({ ...bulk, scope: v }); setWho(null) }} label={t('view.bulkWho')} options={[{ value: 'view', label: t('view.bulkFromTemplate') }, { value: 'all', label: t('view.bulkAll') }]} />
              {bulk.scope === 'view' && <Segmented<ViewTemplate> value={bulk.from} onChange={(v) => { setBulk({ ...bulk, from: v }); setWho(null) }} label={t('view.bulkFrom')} options={tplOptions} />}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-primary-text/70">{t('view.bulkTo')}</span>
            <Segmented<ViewTemplate> value={bulk.view} onChange={(v) => { setBulk({ ...bulk, view: v }); setWho(null) }} label={t('view.bulkTo')} options={tplOptions} />
          </div>
          <AdminSwitch checked={bulk.resetTabs} onChange={(v) => { setBulk({ ...bulk, resetTabs: v }); setWho(null) }} label={t('view.bulkReset')} description={t('view.bulkResetHelp')} />
          {who && (
            <div className="flex flex-col gap-2 rounded-xl border border-primary-text/10 bg-primary-text/[0.03] p-3">
              <p className="font-semibold text-primary-text">{t('view.bulkConfirmTitle', { count: who.count })}</p>
              {who.count === 0 ? (
                <p className="text-primary-text/60">{t('view.bulkNobody')}</p>
              ) : (
                <>
                  <p className="text-xs text-primary-text/70">{t('view.bulkConfirmHelp', { to: t(`view.templates.${bulk.view}`) })}</p>
                  <ul className="flex max-h-60 flex-col gap-1.5 overflow-y-auto">
                    {who.list.map((p) => (
                      <li key={p._id} className="flex items-center justify-between gap-2">
                        <PartnerLink id={p._id} name={p.name} className="text-sm" />
                        <Pill>{p.code}</Pill>
                      </li>
                    ))}
                    {who.count > who.list.length && <li className="text-xs text-primary-text/70">{t('levels.more', { count: who.count - who.list.length })}</li>}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>
      </Dialog>
    </div>
  )
}

function StepTitle({ n, text }: { n: number; text: string }) {
  const num = useNumFmt()
  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid size-6 place-items-center rounded-full bg-accent text-xs font-bold text-on-emphasis">{num(n)}</span>
      {text}
    </span>
  )
}
