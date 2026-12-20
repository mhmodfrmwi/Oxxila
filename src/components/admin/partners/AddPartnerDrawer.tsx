// src/components/admin/partners/AddPartnerDrawer.tsx
import { CheckCircle2, Copy, Loader2, Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { addPartner, lookupPartnerAccount } from '../../../api/partnerHub'
import { useToast } from '../../../context/ToastContext'
import { usePartnerProgram } from '../../../hooks/usePartnerProgram'
import { refreshPendingApplications } from '../../../hooks/useAdminNavBadges'
import type { PartnerAccount } from '../../../types/partnerHub'
import { hubError, initials } from '../../../utils/partnerHub'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { AdminInitialsAvatar } from '../ui/AdminInitialsAvatar'
import { adminInputClass } from '../ui/adminInputStyles'
import { Drawer } from '../ui/Drawer'
import { StatusBadge } from '../ui/StatusBadge'
import { cn } from '../../../lib/cn'
import { NoStoreAccount } from './NoStoreAccount'
import { PartnerTermsFields } from './PartnerTermsFields'
import { emptyTerms, termsErrors, termsPayload } from './partnerTermsForm'

const FORM_ID = 'add-partner-form'

export function AddPartnerDrawer({ open, initialQuery = '', onClose, onAdded }: { open: boolean; initialQuery?: string; onClose: () => void; onAdded: () => void }) {
  const { t } = useTranslation('hub')
  const [round, setRound] = useState(0)
  const [state, setState] = useState<{ ready: boolean; busy: boolean; done: boolean }>({ ready: false, busy: false, done: false })

  function close() {
    onClose()
    // A fresh form next time; after the slide-out, so it does not flash.
    window.setTimeout(() => {
      setRound((n) => n + 1)
      setState({ ready: false, busy: false, done: false })
    }, 300)
  }
  function another() {
    setRound((n) => n + 1)
    setState({ ready: false, busy: false, done: false })
  }

  return (
    <Drawer
      open={open}
      title={t('admin.add.title')}
      onClose={close}
      width="settings"
      footer={
        state.done ? (
          <div className="flex flex-wrap gap-2">
            <AdminButton onClick={close}>{t('admin.add.close')}</AdminButton>
            <AdminButton variant="secondary" onClick={another}>{t('admin.add.another')}</AdminButton>
          </div>
        ) : state.ready ? (
          <div className="flex flex-col gap-3">
            <p className="text-xs leading-5 text-secondary-text">{t('admin.add.note')}</p>
            <AdminButton type="submit" form={FORM_ID} disabled={state.busy} className="self-start">
              {state.busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null}
              {t('admin.add.submit')}
            </AdminButton>
          </div>
        ) : undefined
      }
    >
      <AddPartnerForm key={round} initialQuery={round === 0 ? initialQuery : ''} onState={(patch) => setState((s) => ({ ...s, ...patch }))} onAdded={onAdded} />
    </Drawer>
  )
}

function AddPartnerForm({ initialQuery, onState, onAdded }: {
  initialQuery: string
  onState: (patch: Partial<{ ready: boolean; busy: boolean; done: boolean }>) => void
  onAdded: () => void
}) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const { program } = usePartnerProgram()
  const [query, setQuery] = useState(initialQuery)
  const [searching, setSearching] = useState(false)
  const [found, setFound] = useState<PartnerAccount | null | undefined>(undefined)
  const [terms, setTerms] = useState(() => emptyTerms())
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [done, setDone] = useState<{ name: string; emailed: boolean; url: string } | null>(null)

  async function search(event: FormEvent) {
    event.preventDefault()
    const q = query.trim()
    if (q.length < 5) return
    setSearching(true)
    try {
      const account = (await lookupPartnerAccount(q)).data?.account ?? null
      const blocked = Boolean(account?.isPartner || account?.isAdmin)
      setFound(account)
      setErrors({})
      setTerms(emptyTerms(account?.code))
      onState({ ready: Boolean(account) && !blocked })
    } catch (error) {
      toast.error(hubError(t, error, i18n.language))
    } finally {
      setSearching(false)
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!found) return
    const next = termsErrors(t, terms)
    setErrors(next)
    if (Object.values(next).some(Boolean)) return
    onState({ busy: true })
    try {
      const { emailed, url } = (await addPartner({ userId: found._id, ...termsPayload(terms) })).data!
      setDone({ name: found.name, emailed, url })
      onState({ done: true })
      refreshPendingApplications()
      onAdded()
    } catch (error) {
      toast.error(hubError(t, error, i18n.language))
    } finally {
      onState({ busy: false })
    }
  }

  if (done) {
    return (
      <div className="flex flex-col items-start gap-3">
        <CheckCircle2 size={36} strokeWidth={1.6} className="text-support-success" aria-hidden />
        <h3 className="text-lg font-semibold text-primary-text">{t('admin.add.doneTitle', { name: done.name })}</h3>
        <p className="text-sm text-secondary-text">{t(done.emailed ? 'admin.add.doneEmailed' : 'admin.add.doneNoEmail')}</p>
        <AdminButton
          variant="secondary"
          onClick={() => void navigator.clipboard.writeText(done.url).then(() => toast.success(t('admin.applications.linkCopied')))}
        >
          <Copy size={15} aria-hidden />
          {t('admin.applications.copyLink')}
        </AdminButton>
      </div>
    )
  }

  const blocked = found?.isPartner || found?.isAdmin
  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={(event) => void search(event)}>
        <AdminField label={t('admin.add.find')}>
          {({ id }) => (
            <div className="flex gap-2">
              <input
                id={id}
                dir="ltr"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  if (found !== undefined) {
                    setFound(undefined)
                    onState({ ready: false })
                  }
                }}
                autoComplete="off"
                className={cn(adminInputClass, 'rtl:text-right')}
              />
              <AdminButton type="submit" variant="secondary" disabled={searching || query.trim().length < 5}>
                {searching ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Search size={15} aria-hidden />}
                {t('admin.add.search')}
              </AdminButton>
            </div>
          )}
        </AdminField>
      </form>

      {found ? (
        <div role="status" className="flex items-center gap-3 rounded-xl bg-primary-text/[0.04] p-3">
          <AdminInitialsAvatar size="md" initials={initials(found.name)} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-primary-text">{found.name}</p>
            <p className="truncate text-xs text-secondary-text"><bdi dir="ltr">{found.email}</bdi></p>
          </div>
          <StatusBadge tone={blocked ? 'warning' : 'success'}>
            {t(found.isAdmin ? 'admin.add.isAdmin' : found.isPartner ? 'admin.add.isPartner' : 'admin.add.found')}
          </StatusBadge>
        </div>
      ) : null}

      {found === null ? <NoStoreAccount /> : null}

      {found && !blocked ? (
        <form id={FORM_ID} onSubmit={(event) => void submit(event)} noValidate className="flex flex-col gap-5">
          <PartnerTermsFields
            form={terms}
            program={program}
            errors={errors}
            onChange={(patch) => {
              setTerms((current) => ({ ...current, ...patch }))
              setErrors({})
            }}
          />
        </form>
      ) : null}
    </div>
  )
}
