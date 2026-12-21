// One application on the team's applications page: the details, approve, reject, invite.
import { Copy, ExternalLink, Loader2, MessageCircle, RotateCw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { approvePartnerApplication, invitePartner, rejectPartnerApplication } from '../../../api/partnerHub'
import { useToast } from '../../../context/ToastContext'
import { usePartnerProgram } from '../../../hooks/usePartnerProgram'
import { cn } from '../../../lib/cn'
import type { PartnerApplicationRow } from '../../../types/partnerHub'
import { whatsappLinkForPhone } from '../../../utils/adminOrdersFormat'
import { formatDay, governorateName, hubError, initials, outsideLink } from '../../../utils/partnerHub'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { AdminInitialsAvatar } from '../ui/AdminInitialsAvatar'
import { Dialog } from '../ui/Dialog'
import { usePT } from './hub/hooks'
import { StatusBadge } from './hub/kit'
import { GlassCard } from '../ui/GlassCard'
import { adminButtonClasses } from '../ui/adminButtonStyles'
import { adminInputClass } from '../ui/adminInputStyles'
import { NoStoreAccount } from './NoStoreAccount'
import { PartnerTermsFields } from './PartnerTermsFields'
import { emptyTerms, termsErrors, termsPayload, termsRate, type TermsForm } from './partnerTermsForm'

export function ApplicationCard({ row, canEdit, onDone }: { row: PartnerApplicationRow; canEdit: boolean; onDone: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const { t: tp } = usePT()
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
  const none = <span className="text-secondary-text">{t('admin.applications.none')}</span>
  // One row of quick facts, then the answers the applicant wrote.
  const quick: [string, ReactNode][] = [
    [t('apply.followers'), row.followers ? t(`apply.followersOptions.${row.followers}`) : none],
    [t('admin.applications.governorate'), [governorateName(row.governorate, i18n.language), row.area].filter(Boolean).join(' · ') || none],
    [t('admin.applications.contentType'), row.contentType || none],
    [tp('common.storeAccount'), who],
  ]
  const answers: [string, ReactNode][] = [
    [t('admin.applications.best'), link(row.bestContent, t('admin.applications.openLink'))],
    [t('admin.applications.instagram'), link(row.instagram, t('admin.applications.openProfile'), 'https://www.instagram.com/')],
    [t('admin.applications.facebook'), link(row.facebook, t('admin.applications.openProfile'), 'https://www.facebook.com/')],
    ...(row.tiktok ? [[t('apply.tiktok'), link(row.tiktok, t('admin.applications.openProfile'), 'https://www.tiktok.com/@')] as [string, ReactNode]] : []),
    [t('admin.applications.whatsapp'), <bdi key="w" dir="ltr">{row.whatsapp}</bdi>],
    [t('admin.applications.email'), <bdi key="e" dir="ltr" className="[overflow-wrap:anywhere]">{row.email}</bdi>],
    ...(row.interests?.length ? [[t('admin.applications.interests'), row.interests.map((x) => t(`apply.interests.${x}`)).join(' · ')] as [string, ReactNode]] : []),
    ...(row.ideas ? [[t('admin.applications.ideas'), <span key="i" className="whitespace-pre-line [overflow-wrap:anywhere]">{row.ideas}</span>] as [string, ReactNode]] : []),
  ]

  return (
    <GlassCard strong padding="none" className="pa flex min-w-0 flex-col gap-4 p-5">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <AdminInitialsAvatar size="md" initials={initials(row.name)} />
            <div className="min-w-0">
              <h2 className="flex flex-wrap items-center gap-2 text-base font-semibold text-primary-text">
                {row.name}
                {row.status !== 'pending' && <StatusBadge tone={row.status === 'approved' ? 'ok' : 'danger'}>{t(`admin.applications.${row.status}`)}</StatusBadge>}
              </h2>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-secondary-text">
                {row.instagram && <span className="min-w-0">{link(row.instagram, row.instagram, 'https://www.instagram.com/')}</span>}
                {row.tiktok && <span className="min-w-0">{link(row.tiktok, row.tiktok, 'https://www.tiktok.com/@')}</span>}
                <span>{t('admin.applications.applied')}: {day(row.createdAt)}</span>
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {quick.map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-[10px] bg-primary-text/[0.045] px-3 py-2">
                <dt className="text-xs text-secondary-text">{label}</dt>
                <dd className="break-words text-sm font-semibold text-primary-text">{value}</dd>
              </div>
            ))}
          </dl>

          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {answers.map(([label, value]) => (
              <div key={label} className="min-w-0 border-s-2 border-primary-text/10 ps-3 text-sm">
                <dt className="text-xs text-secondary-text">{label}</dt>
                <dd className="text-primary-text">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {row.status === 'pending' && canEdit ? (
          <div className="flex w-full flex-col gap-2 lg:w-52">
            <div className="rounded-[10px] bg-primary-text/[0.045] px-3 py-2.5 text-xs text-primary-text">
              <p className="font-medium">
                {tiers.length > 1 && tier ? `${arabic ? tier.nameAr : tier.nameEn} · ` : null}
                {program ? t('admin.applications.rate', { rate: termsRate(terms, program) }) : null}
              </p>
              <p className="mt-0.5">
                {t('admin.applications.code')}{' '}
                {terms.code ? <bdi dir="ltr" className="font-bold tracking-wider text-accent">{terms.code}</bdi> : t('admin.applications.noCode')}
              </p>
              <AdminButton variant="ghost" size="sm" className="mt-1.5 -ms-2" aria-expanded={editing} onClick={() => setEditing(!editing)}>{t('admin.applications.change')}</AdminButton>
            </div>
            <AdminButton size="lg" disabled={busy || !account} onClick={approve}>
              {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null}
              {t('admin.applications.approve')}
            </AdminButton>
            <AdminButton size="lg" variant="danger" disabled={busy} onClick={() => setRejecting(true)}>{t('admin.applications.reject')}</AdminButton>
            {whatsapp ? <WhatsApp href={whatsapp} label={t('admin.applications.whatsapp')} /> : null}
          </div>
        ) : null}
      </div>

      {row.status === 'pending' ? (
        canEdit ? (
          <>
            {editing ? (
              <div className="rounded-xl bg-primary-text/[0.04] px-4 py-4">
                <PartnerTermsFields form={terms} program={program} errors={errors} onChange={(patch) => setTerms((current) => ({ ...current, ...patch }))} />
              </div>
            ) : null}
            {account ? null : <NoStoreAccount email={row.email} />}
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
