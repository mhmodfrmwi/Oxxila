// src/pages/admin/AdminPartnerViewPage.tsx — "what they see": programme-wide switches, templates, pilot partners, bulk change.
import { Loader2, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { bulkViewChange, getPartnerDirectory, getViewSettings, saveViewSettings, type BulkBody } from '../../api/partnerAdmin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, PartnerLink, Pill, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { TAB_KEYS, errMsg, useApi, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { Dialog } from '../../components/admin/ui/Dialog'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { FeatureState, PartnerTabKey, ViewSettings, ViewTemplate } from '../../types/partnerAdmin'

export function AdminPartnerViewPage() {
  const { t } = usePT()
  const toast = useToast()
  const num = useNumFmt()
  const { can } = useAdminPermissions()
  const canEdit = can('partners', 'update')
  const { data, error, reload } = useApi(() => getViewSettings(), [])
  const [form, setForm] = useState<ViewSettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [orig, setOrig] = useState('')
  // pilot picker
  const [find, setFind] = useState('')
  const [found, setFound] = useState<{ _id: string; name: string; code: string }[]>([])
  // bulk
  const [bulk, setBulk] = useState<{ scope: 'all' | 'view'; from: ViewTemplate; view: ViewTemplate; resetTabs: boolean }>({ scope: 'view', from: 'full', view: 'sales', resetTabs: false })
  const [who, setWho] = useState<{ count: number; list: { _id: string; name: string; code: string }[] } | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)

  useEffect(() => {
    if (!data) return
    setForm(data)
    setOrig(JSON.stringify([data.features, data.templates, data.defaultView, data.pilot.map((p) => p._id)]))
  }, [data])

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

  if (error && !form) return <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  if (!form) return <LoadingBlock />

  const dirty = JSON.stringify([form.features, form.templates, form.defaultView, form.pilot.map((p) => p._id)]) !== orig
  const setFeature = (k: PartnerTabKey, v: FeatureState) => setForm({ ...form, features: { ...form.features, [k]: v } })
  const setTpl = (tpl: ViewTemplate, k: PartnerTabKey, v: boolean) => setForm({ ...form, templates: { ...form.templates, [tpl]: { ...form.templates[tpl], [k]: v } } })
  const hasPilotTab = TAB_KEYS.some((k) => form.features[k] === 'pilot')

  async function save() {
    if (!form) return
    setSaving(true)
    try {
      const r = await saveViewSettings({ features: form.features, templates: form.templates, defaultView: form.defaultView, pilotPartners: form.pilot.map((p) => p._id) })
      if (r.data) setForm(r.data)
      toast.success(t('common.saved'))
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setSaving(false)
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
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBulkBusy(false)
    }
  }

  const stateOptions = (['closed', 'pilot', 'all'] as const).map((s) => ({ value: s, label: t(`view.states.${s}`) }))
  const tplOptions = [
    { value: 'full' as const, label: t('view.templates.full') },
    { value: 'sales' as const, label: t('view.templates.sales') },
  ]

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('view.title')}
        subtitle={t('view.subtitle')}
        actions={canEdit ? <AdminButton disabled={!dirty || saving} onClick={() => void save()}>{saving && <Loader2 size={14} className="animate-spin" aria-hidden />}{t('common.save')}</AdminButton> : undefined}
      />

      <SectionCard title={t('view.matrixTitle')} subtitle={t('view.matrixHint')}>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-xs text-primary-text/70">
                <th className="px-3 pb-2 text-start font-medium">{t('view.col.tab')}</th>
                <th className="px-3 pb-2 text-start font-medium">{t('view.col.programme')}</th>
                <th className="px-3 pb-2 text-center font-medium">{t('view.templates.full')}<br /><span className="font-normal text-primary-text/70">{t('view.nowCount', { count: num(form.counts.full) })}</span></th>
                <th className="px-3 pb-2 text-center font-medium">{t('view.templates.sales')}<br /><span className="font-normal text-primary-text/70">{t('view.nowCount', { count: num(form.counts.sales) })}</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-primary-text/10">
              {TAB_KEYS.map((k) => {
                const closed = form.features[k] === 'closed'
                return (
                  <tr key={k}>
                    <td className="px-3 py-3 font-semibold text-primary-text">{t(`tabs.${k}`)}</td>
                    <td className="px-3 py-3">
                      <Segmented<FeatureState> value={form.features[k]} disabled={!canEdit} onChange={(v) => setFeature(k, v)} label={t(`tabs.${k}`)} options={stateOptions} />
                    </td>
                    {(['full', 'sales'] as const).map((tpl) => (
                      <td key={tpl} className={cn('px-3 py-3', closed && 'opacity-40')}>
                        <span className="flex justify-center">
                          <AdminSwitch className="w-auto" checked={form.templates[tpl][k]} disabled={!canEdit} onChange={(v) => setTpl(tpl, k, v)} label={<span className="sr-only">{t(`tabs.${k}`)} — {t(`view.templates.${tpl}`)}</span>} />
                        </span>
                      </td>
                    ))}
                  </tr>
                )
              })}
              <tr>
                <td className="px-3 py-3 text-primary-text/60" colSpan={4}>{t('view.always')}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-xs text-primary-text/70">{t('view.custom', { count: form.counts.custom })} {t('view.closedWins')}</p>
        <div className="flex flex-wrap items-center gap-3 border-t border-primary-text/10 pt-4">
          <span className="text-sm font-medium text-primary-text">{t('view.defaultView')}</span>
          <Segmented<ViewTemplate> value={form.defaultView} disabled={!canEdit} onChange={(v) => setForm({ ...form, defaultView: v })} label={t('view.defaultView')} options={tplOptions} />
        </div>
      </SectionCard>

      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard title={t('view.pilotTitle')} subtitle={hasPilotTab ? t('view.pilotHint') : t('view.pilotNone')}>
          <ul className="flex flex-wrap gap-2">
            {form.pilot.length === 0 && <li className="text-sm text-primary-text/70">{t('view.pilotEmpty')}</li>}
            {form.pilot.map((p) => (
              <li key={p._id} className="inline-flex items-center gap-1.5 rounded-full border border-primary-text/10 bg-primary-text/[0.04] py-1 ps-3 pe-1.5 text-sm">
                <PartnerLink id={p._id} name={p.name} className="text-sm" />
                <span dir="ltr" className="text-xs text-primary-text/70">{p.code}</span>
                {canEdit && (
                  <button type="button" aria-label={t('common.remove')} className="rounded-full p-1 text-primary-text/70 hover:bg-support-error/10 hover:text-support-error" onClick={() => setForm({ ...form, pilot: form.pilot.filter((x) => x._id !== p._id) })}>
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
              {found.filter((f) => !form.pilot.some((p) => p._id === f._id)).map((f) => (
                <button key={f._id} type="button" className="flex items-center justify-between rounded-xl border border-primary-text/10 px-3 py-2 text-start text-sm hover:border-accent/40 hover:bg-accent/5" onClick={() => { setForm({ ...form, pilot: [...form.pilot, f] }); setFind('') }}>
                  <span>{f.name}</span>
                  <span dir="ltr" className="text-xs text-primary-text/70">{f.code}</span>
                </button>
              ))}
            </div>
          )}
        </SectionCard>

        {canEdit && (
          <SectionCard title={t('view.bulkTitle')} subtitle={t('view.bulkHint')}>
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-primary-text/70">{t('view.bulkWho')}</span>
                <Segmented<'all' | 'view'> value={bulk.scope} onChange={(v) => { setBulk({ ...bulk, scope: v }); setWho(null) }} label={t('view.bulkWho')} options={[{ value: 'view', label: t('view.bulkFromTemplate') }, { value: 'all', label: t('view.bulkAll') }]} />
                {bulk.scope === 'view' && <Segmented<ViewTemplate> value={bulk.from} onChange={(v) => { setBulk({ ...bulk, from: v }); setWho(null) }} label={t('view.bulkFrom')} options={tplOptions} />}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-primary-text/70">{t('view.bulkTo')}</span>
                <Segmented<ViewTemplate> value={bulk.view} onChange={(v) => { setBulk({ ...bulk, view: v }); setWho(null) }} label={t('view.bulkTo')} options={tplOptions} />
              </div>
              <AdminSwitch checked={bulk.resetTabs} onChange={(v) => { setBulk({ ...bulk, resetTabs: v }); setWho(null) }} label={t('view.bulkReset')} description={t('view.bulkResetHelp')} />
              <AdminButton variant="secondary" className="self-start" disabled={bulkBusy} onClick={() => void previewBulk()}>
                {bulkBusy && <Loader2 size={14} className="animate-spin" aria-hidden />}
                {t('view.bulkPreview')}
              </AdminButton>
            </div>
          </SectionCard>
        )}
      </div>

      <Dialog
        open={Boolean(who)}
        onClose={() => setWho(null)}
        title={t('view.bulkConfirmTitle', { count: who?.count ?? 0 })}
        description={t('view.bulkConfirmHelp', { to: t(`view.templates.${bulk.view}`) })}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setWho(null)}>{t('common.cancel')}</AdminButton>
            <AdminButton disabled={bulkBusy || !who?.count} onClick={() => void applyBulk()}>
              {bulkBusy && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {t('view.bulkApply')}
            </AdminButton>
          </>
        }
      >
        {who && who.count === 0 ? (
          <p className="text-sm text-primary-text/60">{t('view.bulkNobody')}</p>
        ) : (
          <ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto text-sm">
            {who?.list.map((p) => (
              <li key={p._id} className="flex items-center justify-between gap-2">
                <PartnerLink id={p._id} name={p.name} className="text-sm" />
                <Pill>{p.code}</Pill>
              </li>
            ))}
            {who && who.count > who.list.length && <li className="text-xs text-primary-text/70">{t('levels.more', { count: who.count - who.list.length })}</li>}
          </ul>
        )}
      </Dialog>
    </div>
  )
}
