// src/pages/admin/AdminPartnerApplicationsPage.tsx
//
// Dashboard → Partners → Applications: read the content first, then accept or reject.
import { Inbox, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { listPartnerApplications } from '../../api/partnerHub'
import { getPartnerSettings, updatePartnerSettings } from '../../api/partners'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { AddPartnerDrawer } from '../../components/admin/partners/AddPartnerDrawer'
import { ApplicationCard } from '../../components/admin/partners/ApplicationCard'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminInitialsAvatar } from '../../components/admin/ui/AdminInitialsAvatar'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { focusRingClasses } from '../../components/ui/interactionStyles'
import { useToast } from '../../context/ToastContext'
import { refreshPendingApplications } from '../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import { isAbortError } from '../../lib/isAbortError'
import { clearCached } from '../../lib/requestCache'
import type { PartnerApplicationRow, PartnerApplicationStatus } from '../../types/partnerHub'
import { formatAgo, governorateName, hubError, initials } from '../../utils/partnerHub'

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
