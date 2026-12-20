// src/pages/admin/AdminPartnerLevelsPage.tsx — edit the levels, see the impact first, then save.
import { CalendarCheck, Loader2, Percent, Plus, RotateCcw, Trash2, TrendingDown, TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getLevels, previewLevels, saveLevels } from '../../api/partnerAdmin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { LevelsImpact } from '../../components/admin/partners/hub/LevelsImpact'
import { ErrorBlock, IconTile, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { errMsg, useApi, useNumFmt, usePT } from '../../components/admin/partners/hub/hooks'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { Dialog } from '../../components/admin/ui/Dialog'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { LevelsPreview, Tier } from '../../types/partnerAdmin'

interface Draft {
  key: string
  nameAr: string
  nameEn: string
  minMonthlySales: string
  commissionRate: string
  customerDiscount: string
  partners: number
  isNew?: boolean
}

/** When a level changes, one picture per rule. */
const RULES = [['r1', TrendingUp, 'success'], ['r2', CalendarCheck, 'accent'], ['r3', TrendingDown, 'danger'], ['r4', Percent, 'warning']] as const

const toDraft = (t: Tier & { partners?: number }): Draft => ({
  key: t.key,
  nameAr: t.nameAr,
  nameEn: t.nameEn,
  minMonthlySales: String(t.minMonthlySales),
  commissionRate: String(t.commissionRate),
  customerDiscount: String(t.customerDiscount),
  partners: t.partners ?? 0,
})
const toTier = (d: Draft): Tier => ({
  key: d.key,
  nameAr: d.nameAr.trim(),
  nameEn: d.nameEn.trim(),
  minMonthlySales: Number(d.minMonthlySales),
  commissionRate: Number(d.commissionRate),
  customerDiscount: Number(d.customerDiscount),
})

export function AdminPartnerLevelsPage() {
  const { t } = usePT()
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
  const seq = useRef(0)

  useEffect(() => {
    if (!data) return
    setRows(data.tiers.map(toDraft))
    setEnabled(data.enabled)
    setPreview(null)
    setProblem(null)
  }, [data])

  const dirty = useMemo(() => {
    if (!data) return false
    if (enabled !== data.enabled) return true
    if (rows.length !== data.tiers.length) return true
    return rows.some((r, i) => {
      const o = data.tiers[i]!
      return r.key !== o.key || r.nameAr !== o.nameAr || r.nameEn !== o.nameEn || Number(r.minMonthlySales) !== o.minMonthlySales || Number(r.commissionRate) !== o.commissionRate || Number(r.customerDiscount) !== o.customerDiscount
    })
  }, [rows, enabled, data])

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

  function patch(i: number, p: Partial<Draft>) {
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...p } : r)))
  }
  function add() {
    const last = rows[rows.length - 1]
    let n = rows.length + 1
    while (rows.some((r) => r.key === `level${n}`)) n++
    setRows([
      ...rows,
      { key: `level${n}`, nameAr: '', nameEn: '', minMonthlySales: String((Number(last?.minMonthlySales) || 0) + 10000), commissionRate: String(Number(last?.commissionRate) || 20), customerDiscount: String(Number(last?.customerDiscount) || 0), partners: 0, isNew: true },
    ])
  }
  function reset() {
    if (!data) return
    setRows(data.tiers.map(toDraft))
    setEnabled(data.enabled)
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

  const cell = (i: number, field: 'minMonthlySales' | 'commissionRate' | 'customerDiscount', suffix: string, disabled = false) => (
    <span className="relative block">
      <input
        type="number"
        min={0}
        dir="ltr"
        aria-label={t(`levels.cols.${field}`)}
        disabled={!canEdit || disabled}
        value={rows[i]![field]}
        onChange={(e) => patch(i, { [field]: e.target.value } as Partial<Draft>)}
        className={cn(adminInputClass, 'tabular-nums pe-9')}
      />
      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-primary-text/40">{suffix}</span>
    </span>
  )

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('levels.title')}
        subtitle={t('levels.subtitle')}
        actions={data ? <AdminSwitch checked={enabled} disabled={!canEdit} onChange={setEnabled} label={t('levels.enabled')} className="!w-auto rounded-xl border border-primary-text/10 bg-card px-3.5 py-2" /> : undefined}
      />
      {data && !enabled && <p className="rounded-xl bg-support-warning/12 px-4 py-3 text-sm text-support-warning">{t('levels.enabledHelp')}</p>}
      {error && !data ? (
        <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : !data ? (
        <LoadingBlock />
      ) : (
        <div className={cn('grid gap-5 xl:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]', loading && 'opacity-70')}>
          <div className="flex flex-col gap-5">
            <SectionCard title={t('levels.tiers')} subtitle={t('levels.tiersHint')} actions={canEdit && rows.length < 8 ? (
              <AdminButton size="sm" variant="secondary" onClick={add}><Plus size={14} aria-hidden />{t('levels.add')}</AdminButton>
            ) : undefined}>
              <div className="relative overflow-x-auto">
                <table className="w-full min-w-[700px] text-sm">
                  <thead>
                    <tr className="text-start text-xs text-primary-text/70">
                      <th className="px-2 pb-2 text-start font-medium">{t('levels.cols.name')}</th>
                      <th className="px-2 pb-2 text-start font-medium">{t('levels.cols.minMonthlySales')}</th>
                      <th className="px-2 pb-2 text-start font-medium">{t('levels.cols.commissionRate')}</th>
                      <th className="px-2 pb-2 text-start font-medium">{t('levels.cols.customerDiscount')}</th>
                      <th className="px-2 pb-2 text-start font-medium">{t('levels.cols.partners')}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.key} className="align-top">
                        <td className="px-2 py-1.5">
                          <span className="grid min-w-56 grid-cols-2 gap-1.5">
                            <input aria-label={t('levels.nameAr')} placeholder={t('levels.nameAr')} disabled={!canEdit} value={r.nameAr} onChange={(e) => patch(i, { nameAr: e.target.value })} className={adminInputClass} />
                            <input aria-label={t('levels.nameEn')} placeholder={t('levels.nameEn')} dir="ltr" disabled={!canEdit} value={r.nameEn} onChange={(e) => patch(i, { nameEn: e.target.value })} className={adminInputClass} />
                          </span>
                        </td>
                        <td className="px-2 py-1.5">{cell(i, 'minMonthlySales', t('common.egp'), i === 0)}</td>
                        <td className="px-2 py-1.5">{cell(i, 'commissionRate', '%')}</td>
                        <td className="px-2 py-1.5">{cell(i, 'customerDiscount', '%')}</td>
                        <td className="px-2 py-3 tabular-nums text-primary-text/70">{r.isNew ? '—' : num(r.partners)}</td>
                        <td className="px-1 py-1.5">
                          {canEdit && i > 0 && (
                            <button type="button" aria-label={t('levels.remove')} title={t('levels.remove')} onClick={() => setRows(rows.filter((_, j) => j !== i))} className="mt-1 rounded-lg p-2 text-primary-text/70 hover:bg-support-error/10 hover:text-support-error">
                              <Trash2 size={15} aria-hidden />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {data.orphans > 0 && <p className="text-xs text-support-warning">{t('levels.orphans', { count: data.orphans })}</p>}
            </SectionCard>
            <SectionCard title={t('levels.rulesTitle')}>
              <ul className="grid gap-3 sm:grid-cols-2">
                {RULES.map(([key, Icon, tone]) => (
                  <li key={key} className="flex items-center gap-3 rounded-2xl border border-primary-text/10 p-3 text-sm leading-6 text-primary-text/80">
                    <IconTile tone={tone}><Icon size={17} /></IconTile>
                    {t(`levels.rules.${key}`)}
                  </li>
                ))}
              </ul>
            </SectionCard>
          </div>

          <div className="flex flex-col gap-4 xl:sticky xl:top-4 xl:self-start">
            {!dirty ? (
              <SectionCard title={t('levels.impactTitle')}><p className="text-sm text-primary-text/60">{t('levels.noChange')}</p></SectionCard>
            ) : problem ? (
              <div role="alert" className="rounded-2xl border border-support-error/30 bg-support-error/10 p-4 text-sm text-support-error">{problem}</div>
            ) : preview ? (
              <LevelsImpact preview={preview} className={previewing ? 'opacity-60' : undefined} />
            ) : (
              <LoadingBlock className="py-8" />
            )}
            {canEdit && (
              <div className="flex flex-wrap gap-2">
                <AdminButton disabled={!dirty || !preview || previewing || Boolean(problem)} onClick={() => setConfirm(true)}>{t('levels.save')}</AdminButton>
                <AdminButton variant="secondary" disabled={!dirty} onClick={reset}><RotateCcw size={14} aria-hidden />{t('levels.revert')}</AdminButton>
              </div>
            )}
          </div>
        </div>
      )}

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
