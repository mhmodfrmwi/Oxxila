// src/pages/admin/AdminPartnerApplicationsPage.tsx
//
// Dashboard → Partners → Applications: read the content first, then accept or reject.
import { ArrowRight, Inbox, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useSearchParams } from 'react-router-dom'
import { listPartnerApplications } from '../../api/partnerHub'
import { getPartnerSettings, updatePartnerSettings } from '../../api/partners'
import { AdminPageHeader } from '../../components/admin/partners/hub/kit'
import { AddPartnerDrawer } from '../../components/admin/partners/AddPartnerDrawer'
import { useApplicationAge } from '../../components/admin/partners/applicationAge'
import { ApplicationDetail, ApplicationListItem } from '../../components/admin/partners/ApplicationCard'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { AdminTabs } from '../../components/admin/ui/AdminTabs'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { Skeleton } from '../../components/admin/ui/Skeleton'
import { useToast } from '../../context/ToastContext'
import { refreshPendingApplications } from '../../hooks/useAdminNavBadges'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import { isAbortError } from '../../lib/isAbortError'
import { clearCached } from '../../lib/requestCache'
import type { PartnerApplicationRow, PartnerApplicationStatus } from '../../types/partnerHub'
import { hubError } from '../../utils/partnerHub'

const STATUSES = ['pending', 'approved', 'rejected'] as const

type Counts = Partial<Record<PartnerApplicationStatus, number>>
type Loaded = { status: PartnerApplicationStatus; rows: PartnerApplicationRow[]; error: string }

export function AdminPartnerApplicationsPage() {
  const { t } = useTranslation('hub')
  const { can } = useAdminPermissions()
  const age = useApplicationAge()
  const [params, setParams] = useSearchParams()
  const [status, setStatus] = useState<PartnerApplicationStatus>('pending')
  const [loaded, setLoaded] = useState<Loaded | null>(null)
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
  const rows = ready?.rows ?? []
  const idParam = params.get('id')
  // Phone: the detail only opens on a tap. Desktop: the first row is open by default.
  const picked = rows.find((row) => row._id === idParam) ?? null
  const active = picked ?? rows[0] ?? null

  const select = useCallback((id: string | null) => {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (id) next.set('id', id)
      else next.delete('id')
      return next
    }, { replace: true })
  }, [setParams])

  const changeStatus = (next: PartnerApplicationStatus) => {
    setStatus(next)
    select(null)
  }

  /** Accepted or rejected: take it off the list and open the next one waiting. */
  function decided(id: string) {
    const index = rows.findIndex((row) => row._id === id)
    const next = rows[index + 1] ?? rows[index - 1]
    setLoaded((current) => (current ? { ...current, rows: current.rows.filter((row) => row._id !== id) } : current))
    select(next?._id ?? null)
    reload()
  }

  async function recheck(id: string) {
    const response = await listPartnerApplications(status)
    const { rows: fresh, counts: next } = response.data!
    setLoaded({ status, rows: fresh, error: '' })
    setCounts(next)
    return fresh.find((row) => row._id === id)
  }

  const oldest = status === 'pending' && rows.length ? rows.reduce((a, b) => (new Date(b.createdAt) < new Date(a.createdAt) ? b : a)) : null

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader
        title={t('admin.applications.title')}
        subtitle={oldest ? t('admin.applications.subtitlePending', { count: rows.length, age: age(oldest.createdAt) }) : t('admin.applications.subtitle')}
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
        onChange={changeStatus}
        items={STATUSES.map((value) => ({ value, label: t(`admin.applications.${value}`), count: counts[value] ?? 0 }))}
      />
      {!ready ? (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]" role="status" aria-label={t('loading')}>
          <Skeleton className="h-72 rounded-[var(--admin-radius-lg)]" />
          <Skeleton className="hidden h-96 rounded-[var(--admin-radius-lg)] lg:block" />
        </div>
      ) : ready.error ? (
        <EmptyState title={ready.error} action={<AdminButton variant="secondary" onClick={reload}>{t('retry')}</AdminButton>} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Inbox size={28} />}
          title={t(status === 'pending' ? 'admin.applications.allDone' : `admin.applications.empty.${status}`)}
          description={status === 'pending' ? t('admin.applications.emptyText') : undefined}
        />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <GlassCard
            strong
            padding="none"
            className={cn('flex flex-col gap-1 p-2 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto', picked && 'hidden lg:flex')}
          >
            <div role="group" aria-label={t('admin.applications.listAria')} className="flex flex-col gap-1">
              {rows.map((row) => (
                <ApplicationListItem key={row._id} row={row} selected={row._id === active?._id} onSelect={() => select(row._id)} />
              ))}
            </div>
          </GlassCard>
          <div className={cn('min-w-0', !picked && 'hidden lg:block')}>
            <button
              type="button"
              onClick={() => select(null)}
              className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent lg:hidden"
            >
              <ArrowRight size={16} aria-hidden className="ltr:rotate-180" />
              {t('admin.applications.back')}
            </button>
            {active ? (
              <ApplicationDetail
                key={active._id}
                row={active}
                canEdit={can('partners', 'update')}
                onDecided={decided}
                onChanged={reload}
                onRecheck={() => recheck(active._id)}
              />
            ) : null}
          </div>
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
