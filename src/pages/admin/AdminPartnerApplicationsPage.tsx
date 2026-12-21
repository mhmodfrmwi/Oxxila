// src/pages/admin/AdminPartnerApplicationsPage.tsx
//
// Dashboard → Partners → Applications: read the content first, then accept or reject.
import { Inbox, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { listPartnerApplications } from '../../api/partnerHub'
import { getPartnerSettings, updatePartnerSettings } from '../../api/partners'
import { AdminPageHeader } from '../../components/admin/partners/hub/kit'
import { AddPartnerDrawer } from '../../components/admin/partners/AddPartnerDrawer'
import { ApplicationCard } from '../../components/admin/partners/ApplicationCard'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { useToast } from '../../context/ToastContext'
import { refreshPendingApplications } from '../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { isAbortError } from '../../lib/isAbortError'
import { clearCached } from '../../lib/requestCache'
import type { PartnerApplicationRow, PartnerApplicationStatus } from '../../types/partnerHub'
import { hubError } from '../../utils/partnerHub'

const STATUSES = ['pending', 'approved', 'rejected'] as const

type Counts = Partial<Record<PartnerApplicationStatus, number>>

export function AdminPartnerApplicationsPage() {
  const { t } = useTranslation('hub')
  const { can } = useAdminPermissions()
  const [status, setStatus] = useState<PartnerApplicationStatus>('pending')
  const [loaded, setLoaded] = useState<{ status: PartnerApplicationStatus; rows: PartnerApplicationRow[]; error: string } | null>(null)
  const [counts, setCounts] = useState<Counts>({})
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

  return (
    <div className="pa flex flex-col gap-5">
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
        <div className="flex flex-col gap-3.5" role="status" aria-label={t('loading')}>
          <Skeleton className="h-44 rounded-[var(--admin-radius-lg)]" />
          <Skeleton className="h-44 rounded-[var(--admin-radius-lg)]" />
        </div>
      ) : ready.error ? (
        <EmptyState title={ready.error} action={<AdminButton variant="secondary" onClick={reload}>{t('retry')}</AdminButton>} />
      ) : ready.rows.length === 0 ? (
        <EmptyState icon={<Inbox size={28} />} title={t(`admin.applications.empty.${status}`)} description={status === 'pending' ? t('admin.applications.emptyText') : undefined} />
      ) : (
        <div className="flex flex-col gap-3.5" role="group" aria-label={t('admin.applications.listAria')}>
          {ready.rows.map((row) => (
            <ApplicationCard key={row._id} row={row} canEdit={can('partners', 'update')} onDone={reload} />
          ))}
        </div>
      )}
      <AddPartnerDrawer open={adding} initialQuery={prefill} onClose={() => setAdding(false)} onAdded={reload} />
    </div>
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
