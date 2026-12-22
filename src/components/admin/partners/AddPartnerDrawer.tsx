// src/components/admin/partners/AddPartnerDrawer.tsx — pick one or many store users and make them partners.
import { CheckCircle2, ChevronDown, Copy, Loader2, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { addPartner, addPartners, listPartnerCandidates } from '../../../api/partnerHub'
import { useToast } from '../../../context/ToastContext'
import { usePartnerProgram } from '../../../hooks/usePartnerProgram'
import { refreshPendingApplications } from '../../../hooks/useAdminNavBadges'
import type { AddManyResult, CandidateFilter, PartnerCandidate } from '../../../types/partnerHub'
import { hubError, initials } from '../../../utils/partnerHub'
import { AdminButton } from '../ui/AdminButton'
import { AdminInitialsAvatar } from '../ui/AdminInitialsAvatar'
import { AdminPagination } from '../ui/AdminPagination'
import { adminInputClass } from '../ui/adminInputStyles'
import { Drawer } from '../ui/Drawer'
import { cn } from '../../../lib/cn'
import { PartnerTermsFields } from './PartnerTermsFields'
import { emptyTerms, termsErrors, termsPayload, termsRate } from './partnerTermsForm'

const FILTERS: CandidateFilter[] = ['all', 'buyers', 'applied']

interface Outcome {
  added: AddManyResult['added']
  skipped: AddManyResult['skipped']
  url: string
  emailed: boolean
}

export function AddPartnerDrawer({ open, initialQuery = '', onClose, onAdded }: { open: boolean; initialQuery?: string; onClose: () => void; onAdded: () => void }) {
  const [round, setRound] = useState(0)
  const [footer, setFooter] = useState<React.ReactNode>(null)
  const [title, setTitle] = useState('')

  function close() {
    onClose()
    // A fresh list next time; after the slide-out, so it does not flash.
    window.setTimeout(() => setRound((n) => n + 1), 300)
  }

  return (
    <Drawer open={open} title={title} onClose={close} width="xl" footer={footer}>
      <AddPartnerFlow key={round} initialQuery={round === 0 ? initialQuery : ''} onClose={close} onAdded={onAdded} setFooter={setFooter} setTitle={setTitle} onAnother={() => setRound((n) => n + 1)} />
    </Drawer>
  )
}

function AddPartnerFlow({ initialQuery, onClose, onAdded, onAnother, setFooter, setTitle }: {
  initialQuery: string
  onClose: () => void
  onAdded: () => void
  onAnother: () => void
  setFooter: (node: React.ReactNode) => void
  setTitle: (title: string) => void
}) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const { program } = usePartnerProgram()
  const arabic = i18n.language.startsWith('ar')
  const fmt = useMemo(() => new Intl.NumberFormat(arabic ? 'ar-EG-u-nu-latn' : 'en-US'), [arabic])

  const [input, setInput] = useState(initialQuery)
  const [q, setQ] = useState(initialQuery)
  const [filter, setFilter] = useState<CandidateFilter>('all')
  const [page, setPage] = useState(1)
  const [list, setList] = useState<{ rows: PartnerCandidate[]; total: number; pages: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState<Map<string, PartnerCandidate>>(() => new Map())
  const [terms, setTerms] = useState(() => emptyTerms())
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [termsOpen, setTermsOpen] = useState(false)
  const [sendEmail, setSendEmail] = useState(true)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  useEffect(() => {
    const id = window.setTimeout(() => {
      setQ(input)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(id)
  }, [input])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setFailed(false)
    listPartnerCandidates({ q, filter, page }, { signal: controller.signal })
      .then((r) => {
        if (controller.signal.aborted) return
        setList({ rows: r.data?.rows ?? [], total: r.data?.total ?? 0, pages: r.data?.pages ?? 1 })
        setLoading(false)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setFailed(true)
        setLoading(false)
      })
    return () => controller.abort()
  }, [q, filter, page])

  const chosen = [...picked.values()]
  const n = chosen.length
  const rows = list?.rows ?? []
  const selectable = rows.filter((r) => !r.isPartner && !r.suspended)
  const allOnPage = selectable.length > 0 && selectable.every((r) => picked.has(r._id))

  function toggle(row: PartnerCandidate) {
    if (row.isPartner || row.suspended) return
    setPicked((current) => {
      const next = new Map(current)
      if (next.has(row._id)) next.delete(row._id)
      else next.set(row._id, row)
      return next
    })
  }
  function togglePage() {
    setPicked((current) => {
      const next = new Map(current)
      if (allOnPage) selectable.forEach((r) => next.delete(r._id))
      else selectable.forEach((r) => next.set(r._id, r))
      return next
    })
  }

  async function submit() {
    if (n === 0) return
    const next = n === 1 ? termsErrors(t, terms) : {}
    setErrors(next)
    if (Object.values(next).some(Boolean)) {
      setTermsOpen(true)
      return
    }
    setBusy(true)
    try {
      const payload = termsPayload(terms)
      // A code typed by hand needs the single add (it checks the code); otherwise add-many gives back the generated code.
      if (n === 1 && terms.code.trim()) {
        const one = chosen[0]!
        const { emailed, url } = (await addPartner({ userId: one._id, ...payload })).data!
        setOutcome({ added: [{ userId: one._id, name: one.name, code: terms.code }], skipped: [], url, emailed })
      } else {
        const { code: _code, ...shared } = payload
        void _code
        const r = (await addPartners({ userIds: chosen.map((c) => c._id), sendEmail, ...shared })).data!
        setOutcome({ added: r.added, skipped: r.skipped, url: r.url, emailed: sendEmail })
      }
      refreshPendingApplications()
      onAdded()
    } catch (error) {
      toast.error(hubError(t, error, i18n.language))
    } finally {
      setBusy(false)
    }
  }

  const tier = program?.tiers.find((x) => x.key === terms.tier) ?? program?.tiers[0]
  const tierName = tier ? (arabic ? tier.nameAr : tier.nameEn) : ''
  const rate = termsRate(terms, program)
  const submitLabel = n === 1 ? t('admin.add.makeOne', { name: chosen[0]!.name }) : t('admin.add.makeMany', { count: n })

  // The title and the sticky footer live in the drawer frame.
  useEffect(() => {
    setTitle(outcome ? t('admin.add.resultTitle') : t('admin.add.title'))
    if (outcome) {
      setFooter(
        <div className="flex flex-wrap gap-2">
          <AdminButton onClick={onClose}>{t('admin.add.close')}</AdminButton>
          <AdminButton variant="secondary" onClick={onAnother}>{t('admin.add.another')}</AdminButton>
        </div>,
      )
      return
    }
    setFooter(
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-primary-text">{n > 0 ? t('admin.add.picked', { count: n }) : t('admin.add.pickNone')}</span>
          {n > 0 ? (
            <button type="button" onClick={() => setPicked(new Map())} className="text-xs font-medium text-secondary-text hover:text-primary-text">
              {t('admin.add.clear')}
            </button>
          ) : null}
        </div>
        {n > 0 ? (
          <>
            <div className="rounded-xl bg-primary-text/[0.04]">
              <button
                type="button"
                aria-expanded={termsOpen}
                onClick={() => setTermsOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 p-3 text-start"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="text-xs text-secondary-text">{t('admin.add.termsFor', { count: n })}</span>
                  <span className="truncate text-sm font-medium text-primary-text">
                    {[tierName, `${rate}%`, terms.view === 'sales' ? t('admin.terms.sales') : t('admin.terms.full')].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-accent">
                  {t('admin.add.change')}
                  <ChevronDown size={14} aria-hidden className={cn('transition-transform', termsOpen && 'rotate-180')} />
                </span>
              </button>
              {termsOpen ? (
                <div className="max-h-[40vh] overflow-y-auto border-t border-primary-text/10 p-3">
                  <PartnerTermsFields
                    form={terms}
                    program={program}
                    errors={errors}
                    hideCode={n > 1}
                    onChange={(patch) => {
                      setTerms((current) => ({ ...current, ...patch }))
                      setErrors({})
                    }}
                  />
                </div>
              ) : null}
            </div>
            {n > 1 || !terms.code.trim() ? (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-primary-text">
                <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} className="size-4 accent-[var(--color-accent,#615fff)]" />
                {t('admin.add.sendEmail')}
              </label>
            ) : (
              <p className="text-xs leading-5 text-secondary-text">{t('admin.add.note')}</p>
            )}
          </>
        ) : null}
        <AdminButton disabled={busy || n === 0} onClick={() => void submit()} className="self-start">
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null}
          {n > 0 ? submitLabel : t('admin.add.makeMany', { count: 0 })}
        </AdminButton>
      </div>,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome, n, busy, termsOpen, terms, errors, sendEmail, program, picked, i18n.language])

  if (outcome) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col items-start gap-2">
          <CheckCircle2 size={36} strokeWidth={1.6} className="text-support-success" aria-hidden />
          <h3 className="text-lg font-semibold text-primary-text">{t('admin.add.doneMany', { count: outcome.added.length })}</h3>
          {outcome.added.length > 0 ? <p className="text-sm text-secondary-text">{t(outcome.emailed ? 'admin.add.doneEmailed' : 'admin.add.doneNoEmail')}</p> : null}
        </div>
        {outcome.added.length > 0 ? (
          <ul className="flex flex-col divide-y divide-primary-text/10 rounded-xl border border-primary-text/10">
            {outcome.added.map((a) => (
              <li key={a.userId} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="truncate text-sm font-medium text-primary-text">{a.name}</span>
                {a.code ? <bdi dir="ltr" className="font-mono text-xs font-semibold text-accent">{a.code}</bdi> : null}
              </li>
            ))}
          </ul>
        ) : null}
        {outcome.skipped.length > 0 ? (
          <div className="flex flex-col gap-2">
            <h4 className="text-sm font-semibold text-support-warning">{t('admin.add.skippedTitle', { count: outcome.skipped.length })}</h4>
            <ul className="flex flex-col divide-y divide-primary-text/10 rounded-xl border border-support-warning/30">
              {outcome.skipped.map((s) => (
                <li key={s.userId} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="truncate text-sm text-primary-text">{s.name}</span>
                  <span className="shrink-0 text-xs text-secondary-text">{t(`admin.add.reason.${s.reason}`, { defaultValue: s.reason })}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {outcome.added.length > 0 && outcome.url ? (
          <AdminButton
            variant="secondary"
            className="self-start"
            onClick={() => void navigator.clipboard.writeText(outcome.url).then(() => toast.success(t('admin.applications.linkCopied')))}
          >
            <Copy size={15} aria-hidden />
            {t('admin.applications.copyLink')}
          </AdminButton>
        ) : null}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search size={15} aria-hidden className="pointer-events-none absolute inset-y-0 start-3 my-auto text-primary-text/40" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('admin.add.searchPh')}
            aria-label={t('admin.add.searchPh')}
            autoComplete="off"
            className={cn(adminInputClass, 'ps-9')}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('admin.add.filters')}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f)
                setPage(1)
              }}
              className={cn(
                'rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors',
                filter === f ? 'bg-accent/10 text-accent ring-accent/30' : 'text-secondary-text ring-primary-text/15 hover:text-primary-text',
              )}
            >
              {t(`admin.add.filter.${f}`)}
            </button>
          ))}
          {selectable.length > 0 ? (
            <button type="button" onClick={togglePage} className="ms-auto text-xs font-medium text-accent hover:underline">
              {allOnPage ? t('admin.add.unselectPage') : t('admin.add.selectPage')}
            </button>
          ) : null}
        </div>
      </div>

      {loading && !list ? (
        <div className="flex justify-center py-10"><Loader2 size={20} className="animate-spin text-secondary-text" aria-label={t('admin.add.loading')} /></div>
      ) : failed ? (
        <p className="py-8 text-center text-sm text-support-error">{t('admin.add.loadFailed')}</p>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-secondary-text">{t('admin.add.none')}</p>
      ) : (
        <ul className={cn('flex flex-col divide-y divide-primary-text/10 rounded-xl border border-primary-text/10', loading && 'opacity-60')}>
          {rows.map((r) => {
            const on = picked.has(r._id)
            return (
              <li key={r._id}>
                <label className={cn('flex items-center gap-3 px-3 py-2.5', r.isPartner || r.suspended ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-primary-text/[0.03]', on && 'bg-accent/[0.06]')}>
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={r.isPartner || r.suspended}
                    onChange={() => toggle(r)}
                    className="size-4 shrink-0 accent-[var(--color-accent,#615fff)]"
                    aria-label={r.name}
                  />
                  <AdminInitialsAvatar initials={initials(r.name)} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="truncate text-sm font-semibold text-primary-text">{r.name}</span>
                      {r.isPartner || r.suspended ? (
                        <span className="text-xs font-medium text-secondary-text">{t(r.suspended ? 'admin.add.isSuspended' : 'admin.add.isPartner')}</span>
                      ) : r.applied ? (
                        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[0.6875rem] font-medium text-accent">{t('admin.add.applied')}</span>
                      ) : null}
                    </span>
                    <span className="truncate text-xs text-secondary-text">
                      <bdi dir="ltr">{r.email}</bdi>
                      {r.phone ? <> · <bdi dir="ltr">{r.phone}</bdi></> : null}
                    </span>
                    <span className="text-xs text-secondary-text">{t('admin.add.stats', { orders: fmt.format(r.orders), amount: fmt.format(Math.round(r.spent)) })}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}

      {list && list.pages > 1 ? (
        <AdminPagination page={page} totalPages={list.pages} onPageChange={setPage} loading={loading} summary={t('admin.add.total', { total: fmt.format(list.total) })} />
      ) : null}
    </div>
  )
}
