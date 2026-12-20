// src/pages/admin/AdminPartnerApplicationsPage.tsx
//
// Dashboard → Partners → Applications: read the content first, then accept or reject.
import { Copy, ExternalLink, Inbox, Loader2, MessageCircle, RotateCw, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { approvePartnerApplication, invitePartner, listPartnerApplications, rejectPartnerApplication } from '../../api/partnerHub'
import { getPartnerSettings, updatePartnerSettings } from '../../api/partners'
import { AddPartnerDrawer } from '../../components/admin/partners/AddPartnerDrawer'
import { NoStoreAccount } from '../../components/admin/partners/NoStoreAccount'
import { PartnerTermsFields } from '../../components/admin/partners/PartnerTermsFields'
import { emptyTerms, termsErrors, termsPayload, termsRate, type TermsForm } from '../../components/admin/partners/partnerTermsForm'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminButtonClasses } from '../../components/admin/ui/adminButtonStyles'
import { AdminField } from '../../components/admin/ui/AdminField'
import { AdminInitialsAvatar } from '../../components/admin/ui/AdminInitialsAvatar'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { Dialog } from '../../components/admin/ui/Dialog'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { useToast } from '../../context/ToastContext'
import { refreshPendingApplications } from '../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import { cn } from '../../lib/cn'
import { isAbortError } from '../../lib/isAbortError'
import { clearCached } from '../../lib/requestCache'
import type { PartnerApplicationRow, PartnerApplicationStatus } from '../../types/partnerHub'
import { whatsappLinkForPhone } from '../../utils/adminOrdersFormat'
import { formatAgo, formatDay, governorateName, hubError, initials, outsideLink } from '../../utils/partnerHub'

const STATUSES = ['pending', 'approved', 'rejected'] as const
type Counts = Partial<Record<PartnerApplicationStatus, number>>

export function AdminPartnerApplicationsPage() {
  const { t, i18n } = useTranslation('hub')
  const { can } = useAdminPermissions()
  const [status, setStatus] = useState<PartnerApplicationStatus>('pending')
  const [loaded, setLoaded] = useState<{ status: PartnerApplicationStatus; rows: PartnerApplicationRow[]; error: string } | null>(null)
  const [counts, setCounts] = useState<Counts>({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  // Came from a customer's drawer: the new-partner form opens on their account.
  const prefill = (useLocation().state as { addPartner?: string } | null)?.addPartner
  const [adding, setAdding] = useState(Boolean(prefill))

  useEffect(() => {
    const controller = new AbortController()
    listPartnerApplications(status, { signal: controller.signal })
      .then((response) => {
        const { rows, counts: next } = response.data!
        setLoaded({ status, rows, error: '' })
        setCounts(next)
      })
      .catch((error: unknown) => {
        if (!isAbortError(error)) setLoaded({ status, rows: [], error: t('loadFailed') })
      })
    return () => controller.abort()
  }, [status, reloadKey, t])

  const reload = useCallback(() => {
    setReloadKey((n) => n + 1)
    refreshPendingApplications()
  }, [])

  const ready = loaded?.status === status ? loaded : null
  const selected = ready?.rows.find((row) => row._id === selectedId) ?? ready?.rows[0] ?? null

  return (
    <>
      <AdminPageHeader
        title={t('admin.applications.title')}
        subtitle={t('admin.applications.subtitle')}
        actions={
          <>
            <OpenSwitch />
            {can('partners', 'create') ? (
              <AdminButton onClick={() => setAdding(true)}>
                <UserPlus size={16} aria-hidden />
                {t('admin.add.open')}
              </AdminButton>
            ) : null}
          </>
        }
      />
      <AdminTabs
        aria-label={t('admin.applications.title')}
        value={status}
        onChange={setStatus}
        items={STATUSES.map((value) => ({ value, label: t(`admin.applications.${value}`), count: counts[value] ?? 0 }))}
      />
      {!ready ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" role="status" aria-label={t('loading')}>
          <Skeleton className="h-64 rounded-[var(--admin-radius-lg)]" />
          <Skeleton className="h-96 rounded-[var(--admin-radius-lg)]" />
        </div>
      ) : ready.error ? (
        <EmptyState title={ready.error} action={<AdminButton variant="secondary" onClick={reload}>{t('retry')}</AdminButton>} />
      ) : !selected ? (
        <EmptyState icon={<Inbox size={28} />} title={t(`admin.applications.empty.${status}`)} description={status === 'pending' ? t('admin.applications.emptyText') : undefined} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <GlassCard strong padding="none" className="max-h-[32rem] overflow-y-auto p-2" role="group" aria-label={t('admin.applications.listAria')}>
            {ready.rows.map((row) => (
              <button
                key={row._id}
                type="button"
                aria-pressed={row._id === selected._id}
                onClick={() => setSelectedId(row._id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl p-3 text-start transition-colors',
                  focusRingClasses,
                  row._id === selected._id ? 'bg-accent/10' : 'hover:bg-primary-text/[0.04]',
                )}
              >
                <AdminInitialsAvatar size="md" initials={initials(row.name)} />
                <span className="min-w-0">
                  <b className="block truncate text-sm font-semibold text-primary-text">{row.name}</b>
                  <span className="block truncate text-xs text-secondary-text">
                    {governorateName(row.governorate, i18n.language)} · {formatAgo(row.createdAt, i18n.language)}
                  </span>
                </span>
              </button>
            ))}
          </GlassCard>
          <ApplicationCard key={selected._id} row={selected} canEdit={can('partners', 'update')} onDone={reload} />
        </div>
      )}
      <AddPartnerDrawer open={adding} initialQuery={prefill} onClose={() => setAdding(false)} onAdded={reload} />
    </>
  )
}

/** Applications on / off for the whole store. */
function OpenSwitch() {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const { can } = useAdminPermissions()
  const [open, setOpen] = useState<boolean | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    getPartnerSettings()
      .then((response) => active && setOpen(Boolean(response.data?.applicationsOpen)))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  async function change(next: boolean) {
    setOpen(next)
    setSaving(true)
    try {
      await updatePartnerSettings({ applicationsOpen: next })
      clearCached('partner-program')
      toast.success(t(next ? 'admin.applications.opened' : 'admin.applications.closedNow'))
    } catch (error) {
      setOpen(!next)
      toast.error(hubError(t, error, i18n.language))
    } finally {
      setSaving(false)
    }
  }

  if (open === null) return null
  return (
    <AdminSwitch
      className="!w-auto items-center pe-2"
      checked={open}
      disabled={saving || !can('partners', 'update')}
      onChange={(next) => void change(next)}
      label={t('admin.applications.open')}
    />
  )
}

function ApplicationCard({ row, canEdit, onDone }: { row: PartnerApplicationRow; canEdit: boolean; onDone: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const { program } = usePartnerProgram()
  const [terms, setTerms] = useState<TermsForm>(() => emptyTerms(row.suggestedCode))
  const [editing, setEditing] = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [busy, setBusy] = useState(false)
  const errors = termsErrors(t, terms)
  const day = (value: string) => formatDay(value, i18n.language)
  const arabic = i18n.language.startsWith('ar')
  const tiers = program?.tiers ?? []
  const tier = tiers.find((item) => item.key === terms.tier) ?? tiers[0]

  const account = row.account
  const who = !account
    ? t('admin.applications.noAccount')
    : account.orders === 0
      ? t('admin.applications.customerNone')
      : account.lastOrderAt
        ? t('admin.applications.customerLast', { count: account.orders, date: day(account.lastOrderAt) })
        : t('admin.applications.customer', { count: account.orders })

  async function run(action: () => Promise<string>) {
    setBusy(true)
    try {
      toast.success(await action())
      onDone()
    } catch (error) {
      toast.error(hubError(t, error, i18n.language))
      setBusy(false)
    }
  }

  const approve = () => {
    if (Object.keys(errors).length) return setEditing(true)
    void run(async () => {
      const emailed = (await approvePartnerApplication(row._id, termsPayload(terms))).data?.emailed
      return t(emailed ? 'admin.applications.approvedToast' : 'admin.applications.approvedNoEmail')
    })
  }

  const link = (value: string, label: string, base?: string) => {
    if (!value) return <span className="text-secondary-text">{t('admin.applications.none')}</span>
    const href = outsideLink(value, base)
    if (!href) return <span className="[overflow-wrap:anywhere]">{value}</span>
    return (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" title={value} className={cn('inline-flex items-center gap-1.5 font-medium text-accent hover:underline', focusRingClasses)}>
        <bdi className="[overflow-wrap:anywhere]">{base && !/[/:]/.test(value) ? value : label}</bdi>
        <ExternalLink size={13} aria-hidden className="shrink-0" />
      </a>
    )
  }
  const whatsapp = whatsappLinkForPhone(row.whatsapp)
  const facts: [string, ReactNode][] = [
    [t('admin.applications.best'), link(row.bestContent, t('admin.applications.openLink'))],
    [t('admin.applications.instagram'), link(row.instagram, t('admin.applications.openProfile'), 'https://www.instagram.com/')],
    [t('admin.applications.facebook'), link(row.facebook, t('admin.applications.openProfile'), 'https://www.facebook.com/')],
    [t('admin.applications.whatsapp'), <bdi key="w" dir="ltr">{row.whatsapp}</bdi>],
    [t('admin.applications.email'), <bdi key="e" dir="ltr" className="[overflow-wrap:anywhere]">{row.email}</bdi>],
    [t('admin.applications.governorate'), [governorateName(row.governorate, i18n.language), row.area].filter(Boolean).join(' · ')],
    ...(row.interests?.length ? [[t('admin.applications.interests'), row.interests.map((x) => t(`apply.interests.${x}`)).join(' · ')] as [string, ReactNode]] : []),
    ...(row.tiktok ? [[t('apply.tiktok'), link(row.tiktok, t('admin.applications.openProfile'), 'https://www.tiktok.com/@')] as [string, ReactNode]] : []),
    ...(row.followers ? [[t('apply.followers'), t(`apply.followersOptions.${row.followers}`)] as [string, ReactNode]] : []),
    ...(row.contentType ? [[t('admin.applications.contentType'), row.contentType] as [string, ReactNode]] : []),
    ...(row.ideas ? [[t('admin.applications.ideas'), <span key="i" className="whitespace-pre-line [overflow-wrap:anywhere]">{row.ideas}</span>] as [string, ReactNode]] : []),
    [t('admin.applications.applied'), day(row.createdAt)],
  ]

  return (
    <GlassCard strong className="flex min-w-0 flex-col gap-5">
      <div className="flex items-center gap-3.5">
        <AdminInitialsAvatar size="md" initials={initials(row.name)} className="!size-13 !text-base" />
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-primary-text">{row.name}</h2>
          <p className="text-sm text-secondary-text">{who}</p>
        </div>
      </div>

      <dl className="divide-y divide-primary-text/8 overflow-hidden rounded-xl border border-primary-text/8">
        {facts.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-3 px-4 py-3 text-sm sm:grid-cols-[11rem_minmax(0,1fr)]">
            <dt className="font-medium text-secondary-text">{label}</dt>
            <dd className="text-primary-text">{value}</dd>
          </div>
        ))}
      </dl>

      {row.status === 'pending' ? (
        canEdit ? (
          <>
            <div className="rounded-xl bg-primary-text/[0.04] px-4 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <p className="text-primary-text">
                  {tiers.length > 1 && tier ? `${arabic ? tier.nameAr : tier.nameEn} · ` : null}
                  {program ? `${t('admin.applications.rate', { rate: termsRate(terms, program) })} · ` : null}
                  {t('admin.applications.code')}{' '}
                  {terms.code ? <bdi dir="ltr" className="font-bold tracking-wider text-accent">{terms.code}</bdi> : t('admin.applications.noCode')}
                </p>
                <AdminButton variant="secondary" size="sm" aria-expanded={editing} onClick={() => setEditing(!editing)}>{t('admin.applications.change')}</AdminButton>
              </div>
              {editing ? (
                <div className="mt-4 border-t border-primary-text/10 pt-4">
                  <PartnerTermsFields form={terms} program={program} errors={errors} onChange={(patch) => setTerms((current) => ({ ...current, ...patch }))} />
                </div>
              ) : null}
            </div>
            {account ? null : <NoStoreAccount email={row.email} />}
            <div className="flex flex-wrap gap-2">
              <AdminButton size="lg" disabled={busy || !account} onClick={approve}>
                {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null}
                {t('admin.applications.approve')}
              </AdminButton>
              <AdminButton size="lg" variant="danger" disabled={busy} onClick={() => setRejecting(true)}>{t('admin.applications.reject')}</AdminButton>
              {whatsapp ? <WhatsApp href={whatsapp} label={t('admin.applications.whatsapp')} /> : null}
            </div>
          </>
        ) : null
      ) : (
        <div className="flex flex-col gap-3 rounded-xl bg-primary-text/[0.04] px-4 py-3.5 text-sm">
          {row.reviewedAt ? (
            <p className="font-medium text-primary-text">{t('admin.applications.by', { name: row.reviewedBy ?? '—', date: day(row.reviewedAt) })}</p>
          ) : null}
          {row.status === 'rejected' ? (
            <>
              <p dir="auto" className="whitespace-pre-line text-start text-primary-text">{row.rejectReason}</p>
              {row.rejectTip ? <p dir="auto" className="whitespace-pre-line text-start text-secondary-text">{row.rejectTip}</p> : null}
            </>
          ) : (
            <p className="text-secondary-text">
              {row.openedAt ? t('admin.applications.hasOpened', { date: day(row.openedAt) }) : t('admin.applications.notOpened')}
              {!row.openedAt && row.invitedAt ? ` · ${t('admin.applications.invited', { date: day(row.invitedAt) })}` : null}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {row.status === 'approved' && account?.isPartner && canEdit ? <InviteButtons userId={account._id} onSent={onDone} /> : null}
            {whatsapp ? <WhatsApp href={whatsapp} label={t('admin.applications.whatsapp')} /> : null}
          </div>
        </div>
      )}

      <RejectDialog
        open={rejecting}
        row={row}
        busy={busy}
        onClose={() => setRejecting(false)}
        onReject={(payload) =>
          void run(async () => {
            const emailed = (await rejectPartnerApplication(row._id, payload)).data?.emailed
            setRejecting(false)
            return t(emailed ? 'admin.applications.rejectedToast' : 'admin.applications.rejectedNoEmail')
          })
        }
      />
    </GlassCard>
  )
}

function WhatsApp({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={adminButtonClasses({ variant: 'ghost', size: 'lg' })}>
      <MessageCircle size={16} aria-hidden />
      {label}
    </a>
  )
}

function InviteButtons({ userId, onSent }: { userId: string; onSent: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function invite(send: boolean) {
    setBusy(true)
    try {
      const { url } = (await invitePartner(userId, send)).data!
      if (send) {
        toast.success(t('admin.applications.sentAgain'))
        onSent()
      } else {
        await navigator.clipboard.writeText(url)
        toast.success(t('admin.applications.linkCopied'))
      }
    } catch (error) {
      toast.error(hubError(t, error, i18n.language))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <AdminButton size="lg" variant="secondary" disabled={busy} onClick={() => void invite(true)}>
        {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <RotateCw size={15} aria-hidden />}
        {t('admin.applications.sendAgain')}
      </AdminButton>
      <AdminButton size="lg" variant="ghost" disabled={busy} onClick={() => void invite(false)}>
        <Copy size={15} aria-hidden />
        {t('admin.applications.copyLink')}
      </AdminButton>
    </>
  )
}

function RejectDialog({ open, row, busy, onClose, onReject }: {
  open: boolean
  row: PartnerApplicationRow
  busy: boolean
  onClose: () => void
  onReject: (payload: { reason: string; tip: string }) => void
}) {
  const { t, i18n } = useTranslation('hub')
  // The email goes out in the applicant's language, so the ready text is in it too.
  const [theirs] = useState(() => i18n.getFixedT(row.locale ?? 'ar', 'hub'))
  const [reason, setReason] = useState(() => theirs('admin.applications.reasonDefault'))
  const [tip, setTip] = useState(() => theirs('admin.applications.tipDefault'))
  const missing = reason.trim().length < 2
  const area = cn(adminInputClass, 'h-auto min-h-24 py-2.5 leading-6')
  return (
    <Dialog
      open={open}
      title={t('admin.applications.rejectTitle', { name: row.name })}
      description={t('admin.applications.rejectText')}
      onClose={onClose}
      footer={
        <AdminButton variant="danger" disabled={busy || missing} onClick={() => onReject({ reason: reason.trim(), tip: tip.trim() })}>
          {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null}
          {t('admin.applications.rejectSend')}
        </AdminButton>
      }
    >
      <div className="flex flex-col gap-4">
        <AdminField label={t('admin.applications.reason')} error={missing ? t('admin.applications.reasonNeeded') : null}>
          {({ id, describedBy }) => <textarea id={id} aria-describedby={describedBy} dir="auto" maxLength={400} value={reason} onChange={(e) => setReason(e.target.value)} className={area} />}
        </AdminField>
        <AdminField label={t('admin.applications.tip')}>
          {({ id }) => <textarea id={id} dir="auto" maxLength={400} value={tip} onChange={(e) => setTip(e.target.value)} className={area} />}
        </AdminField>
      </div>
    </Dialog>
  )
}
