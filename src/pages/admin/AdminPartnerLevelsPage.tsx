// src/pages/admin/AdminPartnerLevelsPage.tsx — the levels as a ladder: one card each, edit one at a time, see the impact, then save.
import { ArrowDown, ArrowUp, CalendarClock, Gem, Loader2, Medal, Plus, RotateCcw, Star, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLevels, previewLevels, saveLevels } from '../../api/partnerAdmin'
import { LevelsImpact } from '../../components/admin/partners/hub/LevelsImpact'
import { AdminPageHeader, ErrorBlock, IconTile, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { errMsg, tierLabel, useApi, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminField } from '../../components/admin/ui/AdminField'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { Dialog } from '../../components/admin/ui/Dialog'
import { Drawer } from '../../components/admin/ui/Drawer'
import { ADMIN_PARTNER_LIST_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import { tierColor, tierIsGem } from '../../utils/tierStyle'
import type { LevelsPreview, Tier } from '../../types/partnerAdmin'

interface Draft {
  /** Stays the same while the page is open (the key can still be built from the English name). */
  uid: string
  key: string
  nameAr: string
  nameEn: string
  minMonthlySales: string
  commissionRate: string
  customerDiscount: string
  partners: number
  near: number
  /** The number this level had when it was loaded: "close" counts only mean something against it. */
  origMin: number | null
  isNew?: boolean
}

/** When a level changes, one line each. */
const RULES = [['r1', ArrowUp, 'success'], ['r2', CalendarClock, 'accent'], ['r3', ArrowDown, 'danger'], ['r4', Star, 'warning']] as const

const toDraft = (t: Tier & { partners?: number; near?: number }): Draft => ({
  uid: t.key,
  key: t.key,
  nameAr: t.nameAr,
  nameEn: t.nameEn,
  minMonthlySales: String(t.minMonthlySales),
  commissionRate: String(t.commissionRate),
  customerDiscount: String(t.customerDiscount),
  partners: t.partners ?? 0,
  near: t.near ?? 0,
  origMin: t.minMonthlySales,
})
const toTier = (d: Draft): Tier => ({
  key: d.key,
  nameAr: d.nameAr.trim(),
  nameEn: d.nameEn.trim(),
  minMonthlySales: Number(d.minMonthlySales),
  commissionRate: Number(d.commissionRate),
  customerDiscount: Number(d.customerDiscount),
})

/** A level's key from its English name: lowercase letters, numbers and dashes, never one that is taken. */
function keyFrom(nameEn: string, taken: string[], fallback: string) {
  const base = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24)
  let key = base.length >= 2 ? base : fallback
  let n = 2
  while (taken.includes(key)) key = `${base.length >= 2 ? base : fallback}-${n++}`
  return key
}

const sameTier = (r: Draft, o: Tier) =>
  r.nameAr === o.nameAr && r.nameEn === o.nameEn && Number(r.minMonthlySales) === o.minMonthlySales && Number(r.commissionRate) === o.commissionRate && Number(r.customerDiscount) === o.customerDiscount

export function AdminPartnerLevelsPage() {
  const { t, i18n } = usePT()
  const lang = i18n.language
  const rtl = i18n.dir() === 'rtl'
  const toast = useToast()
  const num = useNumFmt()
  const { can } = useAdminPermissions()
  const canEdit = can('partners', 'update')
  const { data, loading, error, reload } = useApi(() => getLevels(), [])
  const [rows, setRows] = useState<Draft[]>([])
  const [enabled, setEnabled] = useState(true)
  const [preview, setPreview] = useState<LevelsPreview | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const seq = useRef(0)

  useEffect(() => {
    if (!data) return
    setRows(data.tiers.map(toDraft))
    setEnabled(data.enabled)
    setPreview(null)
    setProblem(null)
    setEditing(null)
  }, [data])

  // The first level stays first; the others follow their sales number, as they will once saved.
  const ordered = useMemo(() => {
    const [first, ...rest] = rows
    if (!first) return []
    return [first, ...[...rest].sort((a, b) => (Number(a.minMonthlySales) || 0) - (Number(b.minMonthlySales) || 0))]
  }, [rows])

  const changes = useMemo(() => {
    if (!data) return { dirty: false, changed: [] as Draft[], added: [] as Draft[], removed: [] as Tier[], toggled: false }
    const old = new Map(data.tiers.map((o) => [o.key, o]))
    const changed = rows.filter((r) => !r.isNew && old.has(r.key) && !sameTier(r, old.get(r.key)!))
    const added = rows.filter((r) => r.isNew || !old.has(r.key))
    const removed = data.tiers.filter((o) => !rows.some((r) => r.key === o.key))
    const toggled = enabled !== data.enabled
    return { dirty: toggled || changed.length > 0 || added.length > 0 || removed.length > 0, changed, added, removed, toggled }
  }, [rows, enabled, data])
  const dirty = changes.dirty

  let localProblem: string | null = null
  for (const r of rows) {
    if (!r.nameAr.trim() || !r.nameEn.trim()) localProblem = t('levels.errName')
    else if ([r.minMonthlySales, r.commissionRate, r.customerDiscount].some((v) => v === '' || !Number.isFinite(Number(v)) || Number(v) < 0)) localProblem = t('levels.errNumber')
    if (localProblem) break
  }

  // Impact of the draft, refreshed a moment after the last edit. Nothing is written.
  useEffect(() => {
    if (!dirty || localProblem) {
      setPreview(null)
      setProblem(dirty ? localProblem : null)
      return
    }
    const mine = ++seq.current
    setPreviewing(true)
    const id = window.setTimeout(() => {
      previewLevels({ tiers: rows.map(toTier), enabled })
        .then((r) => {
          if (mine !== seq.current) return
          setPreview(r.data ?? null)
          setProblem(null)
        })
        .catch((e) => {
          if (mine !== seq.current) return
          setPreview(null)
          setProblem(errMsg(e) ?? t('common.failed'))
        })
        .finally(() => mine === seq.current && setPreviewing(false))
    }, 450)
    return () => window.clearTimeout(id)
  }, [rows, enabled, dirty, localProblem, t])

  const patch = (uid: string, p: Partial<Draft>) => setRows((rs) => rs.map((r) => (r.uid === uid ? { ...r, ...p } : r)))
  /** The English name of a level that is not saved yet also builds its key. */
  function setNameEn(r: Draft, nameEn: string) {
    if (!r.isNew) return patch(r.uid, { nameEn })
    patch(r.uid, { nameEn, key: keyFrom(nameEn, rows.filter((x) => x.uid !== r.uid).map((x) => x.key), `level-${rows.length + 1}`) })
  }
  function add() {
    const last = ordered[ordered.length - 1]
    const uid = `new-${Date.now()}`
    const key = keyFrom('', rows.map((r) => r.key), `level-${rows.length + 1}`)
    setRows([
      ...rows,
      { uid, key, nameAr: '', nameEn: '', minMonthlySales: String((Number(last?.minMonthlySales) || 0) + 10000), commissionRate: String(Number(last?.commissionRate) || 20), customerDiscount: String(Number(last?.customerDiscount) || 0), partners: 0, near: 0, origMin: null, isNew: true },
    ])
    setEditing(uid)
  }
  function remove(uid: string) {
    setRows((rs) => rs.filter((r) => r.uid !== uid))
    setEditing(null)
  }
  function reset() {
    if (!data) return
    setRows(data.tiers.map(toDraft))
    setEnabled(data.enabled)
    setEditing(null)
  }
  async function save() {
    setSaving(true)
    try {
      await saveLevels({ tiers: rows.map(toTier), enabled })
      toast.success(t('levels.saved'))
      setConfirm(false)
      reload()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setSaving(false)
    }
  }

  const nameOf = (r: { nameAr: string; nameEn: string; key: string }) => tierLabel(r, lang) === r.key && !r.nameAr && !r.nameEn ? t('levels.unnamed') : tierLabel(r, lang)
  const editRow = ordered.find((r) => r.uid === editing)
  const editIndex = editRow ? ordered.indexOf(editRow) : -1
  const maxMin = Math.max(1, ...ordered.map((r) => Number(r.minMonthlySales) || 0))
  const pct = (r: Draft) => ((Number(r.minMonthlySales) || 0) / maxMin) * 100
  const gradient = ordered.length > 1
    ? `linear-gradient(${rtl ? 'to left' : 'to right'}, ${ordered.map((r, i) => `${tierColor(r.key, i)} ${pct(r).toFixed(1)}%`).join(', ')})`
    : tierColor(ordered[0]?.key, 0)

  const impactLine = (p: LevelsPreview) =>
    t('levels.impactLine', {
      up: p.up.count > 0 ? t('levels.impactUp', { count: p.up.count }) : t('levels.impactUpNone'),
      down: p.down.count > 0 ? t('levels.impactDown', { count: p.down.count }) : t('levels.impactDownNone'),
    })

  const levelCard = (r: Draft, i: number) => {
    const color = tierColor(r.key, i)
    const Icon = tierIsGem(r.key, i) ? Gem : Medal
    const edited = changes.changed.some((c) => c.uid === r.uid)
    const showNear = r.near > 0 && r.origMin !== null && Number(r.minMonthlySales) === r.origMin
    return (
      <li
        key={r.uid}
        className="relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-primary-text/10 bg-card p-4 pt-5"
        style={{ boxShadow: `inset 0 3px 0 ${color}` }}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full" style={{ background: `color-mix(in srgb, ${color} 18%, transparent)` }}>
            <Icon size={22} strokeWidth={1.9} aria-hidden style={{ color }} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-primary-text">{nameOf(r)}</h3>
            <p className="text-xs text-primary-text/70">
              {i === 0 ? t('levels.first') : t('levels.fromSales', { amount: num(Number(r.minMonthlySales) || 0) })}
            </p>
          </div>
          {(r.isNew || edited) && (
            <span className="ms-auto shrink-0 rounded-full bg-support-warning/12 px-2 py-0.5 text-[11px] font-medium text-support-warning">{r.isNew ? t('levels.unsaved') : t('levels.edited')}</span>
          )}
        </div>
        <div>
          <p className="flex items-baseline gap-1.5">
            <span dir="ltr" className="text-3xl font-bold tabular-nums text-primary-text">{Number(r.commissionRate) || 0}%</span>
            <span className="text-sm text-primary-text/70">{t('levels.commissionWord')}</span>
          </p>
          <p className="mt-1 text-sm text-primary-text/80">{t('levels.discountLine', { value: Number(r.customerDiscount) || 0 })}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-primary-text/10 pt-3 text-sm">
          {r.isNew ? (
            <span className="text-primary-text/60">{t('levels.nobody')}</span>
          ) : r.partners > 0 ? (
            <span className="flex flex-wrap items-center gap-x-1.5">
              <Link to={`${ADMIN_PARTNER_LIST_PATH}?tier=${encodeURIComponent(r.key)}`} className="font-medium text-accent hover:underline">
                {t('levels.partners', { count: r.partners })} <span aria-hidden className="inline-block rtl:rotate-180">→</span>
              </Link>
              {showNear && <span title={t('levels.nearHint')} className="text-xs text-support-warning">· {t('levels.near', { count: r.near })}</span>}
            </span>
          ) : (
            <span className="flex flex-wrap items-center gap-x-1.5 text-primary-text/60">
              {t('levels.nobody')}
              {showNear && <span title={t('levels.nearHint')} className="text-xs text-support-warning">· {t('levels.near', { count: r.near })}</span>}
            </span>
          )}
          {canEdit && (
            <AdminButton size="sm" variant="secondary" onClick={() => setEditing(r.uid)}>{t('levels.edit')}</AdminButton>
          )}
        </div>
      </li>
    )
  }

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('levels.title')}
        subtitle={t('levels.subtitle')}
        actions={data ? <AdminSwitch checked={enabled} disabled={!canEdit} onChange={setEnabled} label={t('levels.enabled')} className="!w-auto rounded-xl border border-primary-text/10 bg-card px-3.5 py-2" /> : undefined}
      />
      {data && !enabled && <p className="rounded-xl bg-support-warning/12 px-4 py-3 text-sm text-support-warning">{t('levels.enabledHelp', { rate: data.defaultRate })}</p>}
      {error && !data ? (
        <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : !data ? (
        <LoadingBlock />
      ) : (
        <>
          <SectionCard title={t('levels.tiers')} subtitle={t('levels.tiersHint')} className={cn(loading && 'opacity-70')}>
            <ul className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4', !enabled && 'opacity-75')}>
              {ordered.map(levelCard)}
              {canEdit && ordered.length < 8 && (
                <li className="flex">
                  <button
                    type="button"
                    onClick={add}
                    className="flex min-h-36 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary-text/20 p-4 text-sm font-medium text-primary-text/70 transition-colors hover:border-accent/50 hover:text-accent"
                  >
                    <Plus size={20} aria-hidden />
                    {t('levels.add')}
                  </button>
                </li>
              )}
            </ul>

            <div className="px-6 pb-9 pt-2" role="img" aria-label={t('levels.barLabel')}>
              <div className="relative h-2.5 rounded-full" style={{ background: gradient }}>
                {ordered.map((r, i) => (
                  <span key={r.uid} className="absolute top-1/2" style={{ insetInlineStart: `${pct(r)}%` }}>
                    <span className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card rtl:translate-x-1/2" style={{ background: tierColor(r.key, i) }} />
                    <span className="absolute top-3 -translate-x-1/2 whitespace-nowrap text-[11px] tabular-nums text-primary-text/70 rtl:translate-x-1/2">
                      {num(Number(r.minMonthlySales) || 0)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
            {data.orphans > 0 && <p className="text-xs text-support-warning">{t('levels.orphans', { count: data.orphans })}</p>}
          </SectionCard>

          <SectionCard title={t('levels.rulesTitle')}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {RULES.map(([key, Icon, tone]) => (
                <li key={key} className="flex items-center gap-3 text-sm leading-6 text-primary-text/80">
                  <IconTile tone={tone}><Icon size={17} /></IconTile>
                  {t(`levels.rules.${key}`)}
                </li>
              ))}
            </ul>
          </SectionCard>

          {canEdit && dirty && (
            <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-primary-text/10 bg-[var(--admin-popover-bg)] p-4 shadow-xl sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 text-sm">
                <p className="font-bold text-primary-text">{t('levels.pending')}</p>
                <ul className="mt-1 flex flex-col gap-0.5 text-xs text-primary-text/70">
                  {changes.toggled && <li>{enabled ? t('levels.switchedOn') : t('levels.switchedOff')}</li>}
                  {changes.changed.length > 0 && <li>{t('levels.changedNames', { names: changes.changed.map(nameOf).join('، ') })}</li>}
                  {changes.added.length > 0 && <li>{t('levels.addedNames', { names: changes.added.map(nameOf).join('، ') })}</li>}
                  {changes.removed.length > 0 && <li>{t('levels.removedNames', { names: changes.removed.map(nameOf).join('، ') })}</li>}
                  {problem ? <li role="alert" className="text-support-error">{problem}</li> : preview ? <li className={previewing ? 'opacity-60' : undefined}>{impactLine(preview)}</li> : null}
                </ul>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <AdminButton disabled={!preview || previewing || Boolean(problem)} onClick={() => setConfirm(true)}>{t('levels.save')}</AdminButton>
                <AdminButton variant="secondary" onClick={reset}><RotateCcw size={14} aria-hidden />{t('levels.revert')}</AdminButton>
              </div>
            </div>
          )}
        </>
      )}

      <Drawer
        open={Boolean(editRow)}
        onClose={() => setEditing(null)}
        width="md"
        title={editRow ? (editRow.isNew && !editRow.nameAr ? t('levels.newTitle') : t('levels.editTitle', { name: nameOf(editRow) })) : ''}
        footer={
          <div className="flex items-center justify-between gap-2">
            {editRow && editIndex > 0 ? (
              <AdminButton variant="secondary" onClick={() => remove(editRow.uid)} className="text-support-error">
                <Trash2 size={14} aria-hidden />{t('levels.remove')}
              </AdminButton>
            ) : <span />}
            <AdminButton onClick={() => setEditing(null)}>{t('levels.done')}</AdminButton>
          </div>
        }
      >
        {editRow && (
          <div className="flex flex-col gap-4">
            <AdminField label={t('levels.nameAr')}>
              {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} value={editRow.nameAr} onChange={(e) => patch(editRow.uid, { nameAr: e.target.value })} className={adminInputClass} />}
            </AdminField>
            <AdminField label={t('levels.nameEn')}>
              {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} dir="ltr" value={editRow.nameEn} onChange={(e) => setNameEn(editRow, e.target.value)} className={adminInputClass} />}
            </AdminField>
            {(
              [
                ['minMonthlySales', t('common.egp'), editIndex === 0 ? t('levels.firstLocked') : t('levels.minHelp')],
                ['commissionRate', '%', t('levels.commissionHelp')],
                ['customerDiscount', '%', t('levels.discountHelp')],
              ] as const
            ).map(([field, suffix, help]) => (
              <AdminField key={field} label={t(`levels.cols.${field}`)} help={help}>
                {({ id, describedBy }) => (
                  <span className="relative block">
                    <input
                      id={id}
                      aria-describedby={describedBy}
                      type="number"
                      min={0}
                      dir="ltr"
                      disabled={field === 'minMonthlySales' && editIndex === 0}
                      value={editRow[field]}
                      onChange={(e) => patch(editRow.uid, { [field]: e.target.value } as Partial<Draft>)}
                      className={cn(adminInputClass, 'tabular-nums pe-12')}
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-primary-text/40">{suffix}</span>
                  </span>
                )}
              </AdminField>
            ))}
            <div className="rounded-xl bg-primary-text/[0.05] px-3.5 py-3 text-sm text-primary-text/80" aria-live="polite">
              {!dirty ? (
                t('levels.impactIdle')
              ) : problem ? (
                <span className="text-support-error">{problem}</span>
              ) : preview ? (
                <span className={previewing ? 'opacity-60' : undefined}>{impactLine(preview)}</span>
              ) : (
                <Loader2 size={14} className="animate-spin" aria-hidden />
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t('levels.confirmTitle')}
        description={t('levels.confirmHelp')}
        size="lg"
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setConfirm(false)}>{t('common.cancel')}</AdminButton>
            <AdminButton disabled={saving} onClick={() => void save()}>
              {saving && <Loader2 size={14} className="animate-spin" aria-hidden />}
              {t('levels.confirmSave')}
            </AdminButton>
          </>
        }
      >
        {preview && <LevelsImpact preview={preview} />}
      </Dialog>
    </div>
  )
}
