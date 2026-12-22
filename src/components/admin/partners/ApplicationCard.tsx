// One application on the team's applications page: a compact list row and the detail with the decision bar.
import { Camera, Check, ChevronDown, Clapperboard, Copy, ExternalLink, Link2, Loader2, MapPin, MessageCircle, Music2, Pencil, Play, Quote, RefreshCw, RotateCw, Tag, TriangleAlert, Users } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { approvePartnerApplication, invitePartner, rejectPartnerApplication } from '../../../api/partnerHub'
import { REGISTER_PATH } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { usePartnerProgram } from '../../../hooks/usePartnerProgram'
import { cn } from '../../../lib/cn'
import type { PartnerApplicationRow } from '../../../types/partnerHub'
import { whatsappLinkForPhone } from '../../../utils/adminOrdersFormat'
import { discountLabel, formatDay, governorateName, hubError, initials, outsideLink } from '../../../utils/partnerHub'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { AdminField } from '../ui/AdminField'
import { AdminInitialsAvatar } from '../ui/AdminInitialsAvatar'
import { Dialog } from '../ui/Dialog'
import { GlassCard } from '../ui/GlassCard'
import { adminButtonClasses } from '../ui/adminButtonStyles'
import { adminInputClass } from '../ui/adminInputStyles'
import { Pill, SectionCard, StatusBadge } from './hub/kit'
import { useApplicationAge } from './applicationAge'
import { PartnerTermsFields } from './PartnerTermsFields'
import { emptyTerms, termsErrors, termsPayload, termsRate, type TermsForm } from './partnerTermsForm'

const SOCIAL = {
  instagram: 'https://www.instagram.com/',
  tiktok: 'https://www.tiktok.com/@',
  facebook: 'https://www.facebook.com/',
} as const

/** "@name" from a handle or a profile link. */
function handleOf(value?: string) {
  const text = (value ?? '').trim()
  if (!text) return ''
  const plain = /^@?([\w.]+)$/.exec(text)?.[1]
  if (plain) return `@${plain}`
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
    const last = url.pathname.split('/').filter(Boolean).at(-1)
    return last ? `@${last.replace(/^@/, '')}` : url.hostname
  } catch {
    return text
  }
}

const mainHandle = (row: PartnerApplicationRow) => handleOf(row.instagram) || handleOf(row.tiktok)

export function ApplicationListItem({ row, selected, onSelect }: { row: PartnerApplicationRow; selected: boolean; onSelect: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const age = useApplicationAge()
  const handle = mainHandle(row)
  const place = governorateName(row.governorate, i18n.language)
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      className={cn(
        'flex w-full min-w-0 items-start gap-3 rounded-xl px-3 py-3 text-start transition-colors',
        selected ? 'bg-accent/[0.12] ring-1 ring-inset ring-accent/45' : 'hover:bg-primary-text/[0.05]',
        focusRingClasses,
      )}
    >
      <AdminInitialsAvatar size="md" initials={initials(row.name)} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold leading-5 text-primary-text">{row.name}</span>
          {row.followers ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-text/[0.07] px-2 py-0.5 text-[0.6875rem] font-medium text-primary-text/80">
              <Users size={11} aria-hidden />
              {t(`apply.followersOptions.${row.followers}`)}
            </span>
          ) : null}
        </span>
        {/* The handle reads left to right but sits at the start of the line, under the name. */}
        {handle ? <span className="truncate text-xs leading-4 text-primary-text/75"><bdi dir="ltr">{handle}</bdi></span> : null}
        <span className="truncate text-xs leading-4 text-secondary-text">{[place, age(row.createdAt)].filter(Boolean).join(' · ')}</span>
        {!row.account ? (
          <span className="mt-0.5 inline-flex w-fit items-center gap-1 rounded-full bg-support-warning/12 px-2 py-0.5 text-[0.6875rem] font-medium text-support-warning">
            <TriangleAlert size={11} aria-hidden />
            {t('admin.applications.noAccountChip')}
          </span>
        ) : null}
      </span>
    </button>
  )
}

/** One part of the deal, with its name above it. */
function DealItem({ label, value, note, className }: { label: string; value: ReactNode; note?: string; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col rounded-xl bg-primary-text/[0.05] px-3 py-2', className)}>
      <dt className="text-xs text-secondary-text">{label}</dt>
      <dd className="m-0 truncate text-[0.9375rem] font-bold leading-6 text-primary-text">{value}</dd>
      {note ? <dd className="m-0 line-clamp-2 text-xs leading-4 text-secondary-text max-lg:hidden">{note}</dd> : null}
    </div>
  )
}

const chipClass = 'inline-flex max-w-full items-center gap-1.5 rounded-full bg-primary-text/[0.06] px-3 py-1.5 text-xs font-medium text-primary-text'

function Chip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className={chipClass}>
      <span className="shrink-0 text-secondary-text" aria-hidden>{icon}</span>
      <span className="min-w-0 break-words">{children}</span>
    </span>
  )
}

function ExternalButton({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}>
      {icon}
      {children}
    </a>
  )
}

function platformOf(href: string) {
  const host = (() => {
    try {
      return new URL(href).hostname.replace(/^www\./, '')
    } catch {
      return ''
    }
  })()
  if (/instagram\.com$/.test(host)) return { key: 'instagram', icon: <Camera size={18} aria-hidden />, host }
  if (/tiktok\.com$/.test(host)) return { key: 'tiktok', icon: <Music2 size={18} aria-hidden />, host }
  if (/(facebook\.com|fb\.watch|fb\.com)$/.test(host)) return { key: 'facebook', icon: <Users size={18} aria-hidden />, host }
  if (/(youtube\.com|youtu\.be)$/.test(host)) return { key: '', icon: <Play size={18} aria-hidden />, host }
  return { key: '', icon: <Link2 size={18} aria-hidden />, host }
}

export function ApplicationDetail({ row, canEdit, onDecided, onChanged, onRecheck }: {
  row: PartnerApplicationRow
  canEdit: boolean
  /** Accepted or rejected: the page moves on to the next waiting application. */
  onDecided: (id: string) => void
  onChanged: () => void
  /** Reloads and returns this application as it is now. */
  onRecheck: () => Promise<PartnerApplicationRow | undefined>
}) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const { program } = usePartnerProgram()
  const [terms, setTerms] = useState<TermsForm>(() => emptyTerms(row.suggestedCode))
  const [editing, setEditing] = useState(false)
  const dealTop = useRef<HTMLDivElement>(null)
  // The card stops sticking to the bottom while it is open, so bring its start into view.
  useEffect(() => {
    if (editing) dealTop.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [editing])
  const [rejecting, setRejecting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(false)
  const errors = termsErrors(t, terms)
  const day = (value: string) => formatDay(value, i18n.language)
  const arabic = i18n.language.startsWith('ar')
  const tiers = program?.tiers ?? []
  const tier = tiers.find((item) => item.key === terms.tier) ?? tiers[0]
  const account = row.account
  const whatsapp = whatsappLinkForPhone(row.whatsapp)

  async function run(action: () => Promise<string>) {
    setBusy(true)
    try {
      toast.success(await action())
      onDecided(row._id)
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

  async function recheck() {
    setChecking(true)
    try {
      const fresh = await onRecheck()
      toast[fresh?.account ? 'success' : 'info'](t(fresh?.account ? 'admin.applications.recheckFound' : 'admin.applications.recheckStill'))
    } catch (error) {
      toast.error(hubError(t, error, i18n.language))
    } finally {
      setChecking(false)
    }
  }

  const registerUrl = `${window.location.origin}${REGISTER_PATH}`
  const copyRegister = () => void navigator.clipboard.writeText(registerUrl).then(() => toast.success(t('admin.applications.linkCopied')))
  // The message goes out in the applicant's language.
  const registerWhatsapp = whatsapp
    ? `${whatsapp}?text=${encodeURIComponent(i18n.getFixedT(row.locale ?? 'ar', 'hub')('admin.applications.registerMsg', { name: row.name, email: row.email, url: registerUrl }))}`
    : null

  const links = (['instagram', 'tiktok', 'facebook'] as const).map((key) => ({ key, value: (row[key] ?? '').trim() })).filter((item) => item.value)
  const best = row.bestContent?.trim() ? outsideLink(row.bestContent) : null
  const platform = best ? platformOf(best) : null
  const interests = row.interests?.map((x) => t(`apply.interests.${x}`)).join(' · ')
  const place = [governorateName(row.governorate, i18n.language), row.area].filter(Boolean).join(' · ')
  const who = !account
    ? t('admin.applications.noAccount')
    : account.orders === 0
      ? t('admin.applications.customerNone')
      : account.lastOrderAt
        ? t('admin.applications.customerLast', { count: account.orders, date: day(account.lastOrderAt) })
        : t('admin.applications.customer', { count: account.orders })

  const decision = (
    <>
      <AdminButton variant="danger" disabled={busy} onClick={() => setRejecting(true)}>{t('admin.applications.decline')}</AdminButton>
      <AdminButton size="lg" disabled={busy || !account} loading={busy} onClick={approve}>
        {t('admin.applications.accept')}
      </AdminButton>
    </>
  )

  return (
    <div className="flex min-w-0 flex-col gap-4 pb-20 lg:pb-0">
      <SectionCard className="gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <AdminInitialsAvatar size="md" initials={initials(row.name)} />
            <div className="min-w-0">
              <h2 className="flex flex-wrap items-center gap-2 text-lg font-bold text-primary-text">
                {row.name}
                {row.status !== 'pending' && <StatusBadge tone={row.status === 'approved' ? 'ok' : 'danger'}>{t(`admin.applications.${row.status}`)}</StatusBadge>}
              </h2>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-secondary-text">
                <span>{t('admin.applications.applied')}: {day(row.createdAt)}</span>
                <span aria-hidden>·</span>
                <bdi dir="ltr" className="[overflow-wrap:anywhere]">{row.email}</bdi>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {links.map(({ key, value }) => {
              const href = outsideLink(value, SOCIAL[key])
              const label = t(key === 'tiktok' ? 'apply.tiktok' : `admin.applications.${key}`)
              if (!href) return <Pill key={key}>{label}: {value}</Pill>
              return (
                <ExternalButton key={key} href={href} icon={key === 'instagram' ? <Camera size={15} aria-hidden /> : key === 'tiktok' ? <Music2 size={15} aria-hidden /> : <Users size={15} aria-hidden />}>
                  {label}
                </ExternalButton>
              )
            })}
            {whatsapp ? (
              <ExternalButton href={whatsapp} icon={<MessageCircle size={15} aria-hidden />}>
                {t('admin.applications.whatsapp')} <bdi dir="ltr" className="text-secondary-text">{row.whatsapp}</bdi>
              </ExternalButton>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {row.followers ? <Chip icon={<Users size={14} />}>{t(`apply.followersOptions.${row.followers}`)}</Chip> : null}
          {row.contentType ? <Chip icon={<Clapperboard size={14} />}>{row.contentType}</Chip> : null}
          {place ? <Chip icon={<MapPin size={14} />}>{place}</Chip> : null}
          {interests ? <Chip icon={<Tag size={14} />}>{interests}</Chip> : null}
          {account ? <Chip icon={<Check size={14} />}>{who}</Chip> : null}
        </div>

        {row.bestContent?.trim() ? (
          best && platform ? (
            <a
              href={best}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className={cn('flex items-center gap-3.5 rounded-2xl bg-accent/[0.07] px-4 py-3.5 ring-1 ring-inset ring-accent/20 transition-colors hover:bg-accent/[0.12]', focusRingClasses)}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">{platform.icon}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-xs text-secondary-text">{t('admin.applications.best')}</span>
                <span className="truncate text-sm font-semibold text-primary-text">
                  {platform.key ? (platform.key === 'tiktok' ? t('apply.tiktok') : t(`admin.applications.${platform.key}`)) : <bdi dir="ltr">{platform.host}</bdi>}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-accent">
                {t('admin.applications.openLink')}
                <ExternalLink size={15} aria-hidden />
              </span>
            </a>
          ) : (
            <div className="rounded-2xl bg-accent/[0.07] px-4 py-3.5 ring-1 ring-inset ring-accent/20">
              <p className="text-xs text-secondary-text">{t('admin.applications.best')}</p>
              <p dir="auto" className="text-sm text-primary-text [overflow-wrap:anywhere]">{row.bestContent}</p>
            </div>
          )
        ) : null}

        {row.ideas?.trim() ? (
          <figure className="flex flex-col gap-2">
            <figcaption className="text-xs text-secondary-text">{t('admin.applications.ideas')}</figcaption>
            <blockquote className="relative rounded-xl border-s-[3px] border-primary-text/15 bg-primary-text/[0.04] py-3 pe-10 ps-4">
              <Quote size={16} aria-hidden className="absolute end-3 top-3 text-primary-text/15" />
              <p dir="auto" className="whitespace-pre-line text-start text-sm leading-7 text-primary-text [overflow-wrap:anywhere]">{row.ideas}</p>
            </blockquote>
          </figure>
        ) : null}

        {row.status !== 'pending' ? (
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
              <>
                {account?.code ? (
                  <p className="text-primary-text">{t('admin.applications.code')}: <bdi dir="ltr" className="font-bold tracking-wider text-accent">{account.code}</bdi></p>
                ) : null}
                <p className="text-secondary-text">
                  {row.openedAt ? t('admin.applications.hasOpened', { date: day(row.openedAt) }) : t('admin.applications.notOpened')}
                  {!row.openedAt && row.invitedAt ? ` · ${t('admin.applications.invited', { date: day(row.invitedAt) })}` : null}
                </p>
              </>
            )}
            {row.status === 'approved' && account?.isPartner && canEdit ? (
              <div className="flex flex-wrap gap-2">
                <InviteButtons userId={account._id} onSent={onChanged} />
              </div>
            ) : null}
          </div>
        ) : null}
      </SectionCard>

      {row.status === 'pending' && canEdit ? (
        <GlassCard
          strong
          padding="none"
          className={cn('flex flex-col gap-3 border border-border-subtle p-4', !editing && 'lg:sticky lg:bottom-3 lg:z-30')}
        >
          {account ? null : (
            <div role="status" className="flex flex-col gap-2.5 rounded-xl bg-support-warning/10 px-3.5 py-3 text-sm">
              <p className="flex items-start gap-2 font-medium leading-6 text-primary-text">
                <TriangleAlert size={16} aria-hidden className="mt-1 shrink-0 text-support-warning" />
                <span>{t('admin.applications.needAccountFirst', { email: `\u2066${row.email}\u2069` })}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <AdminButton variant="secondary" size="sm" onClick={copyRegister}>
                  <Copy size={15} aria-hidden />
                  {t('admin.add.copyRegister')}
                </AdminButton>
                {registerWhatsapp ? (
                  <a href={registerWhatsapp} target="_blank" rel="noopener noreferrer" className={adminButtonClasses({ variant: 'secondary', size: 'sm' })}>
                    <MessageCircle size={15} aria-hidden />
                    {t('admin.applications.registerWhatsapp')}
                  </a>
                ) : null}
                <AdminButton variant="ghost" size="sm" loading={checking} onClick={() => void recheck()}>
                  <RefreshCw size={15} aria-hidden />
                  {t('admin.applications.recheck')}
                </AdminButton>
              </div>
            </div>
          )}
          <div ref={dealTop} className="flex scroll-mt-36 items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-primary-text">{t('admin.applications.deal.title')}</h3>
            <AdminButton variant="secondary" size="sm" aria-expanded={editing} onClick={() => setEditing(!editing)}>
              {editing ? <ChevronDown size={14} aria-hidden className="rotate-180" /> : <Pencil size={14} aria-hidden />}
              {t(editing ? 'admin.applications.deal.done' : 'admin.applications.deal.change')}
            </AdminButton>
          </div>
          <div className={cn('flex flex-col gap-3', !editing && 'xl:flex-row xl:items-stretch')}>
            {editing ? (
              <div className="min-w-0 flex-1 rounded-xl bg-primary-text/[0.04] p-4">
                <PartnerTermsFields form={terms} program={program} errors={errors} onChange={(patch) => setTerms((current) => ({ ...current, ...patch }))} />
              </div>
            ) : (
              <dl className="m-0 grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
                {!program || (tiers.length > 1 && tier) ? <DealItem label={t('admin.terms.level')} value={tier ? (arabic ? tier.nameAr : tier.nameEn) : '…'} /> : null}
                <DealItem label={t('admin.applications.deal.rate')} value={program ? `${termsRate(terms, program)}%` : '…'} note={t('admin.applications.deal.rateNote')} />
                <DealItem
                  label={t('admin.applications.deal.code')}
                  value={terms.code ? <bdi dir="ltr" className="tracking-wider text-accent">{terms.code}</bdi> : t('admin.applications.noCode')}
                  note={program ? t('admin.applications.deal.codeNote', { discount: discountLabel(t, program.discount) }) : undefined}
                />
                <DealItem label={t('admin.applications.deal.view')} value={t(terms.view === 'sales' ? 'admin.terms.sales' : 'admin.terms.full')} note={t(terms.view === 'sales' ? 'admin.terms.salesText' : 'admin.terms.fullText')} />
              </dl>
            )}
            <div className={cn('hidden shrink-0 items-center gap-2 lg:flex', editing ? 'justify-end' : 'max-xl:[&>*]:flex-1')}>{decision}</div>
          </div>
        </GlassCard>
      ) : null}
      {/* Phones: only the two buttons stay on screen. */}
      {row.status === 'pending' && canEdit ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-border-subtle bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden [&>*]:flex-1">{decision}</div>
      ) : null}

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
    </div>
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
      <AdminButton size="md" variant="secondary" disabled={busy} onClick={() => void invite(true)}>
        {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <RotateCw size={15} aria-hidden />}
        {t('admin.applications.sendAgain')}
      </AdminButton>
      <AdminButton size="md" variant="ghost" disabled={busy} onClick={() => void invite(false)}>
        <Copy size={15} aria-hidden />
        {t('admin.applications.copyLink')}
      </AdminButton>
    </>
  )
}

const QUICK = ['skin', 'small', 'noContent', 'incomplete'] as const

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
  const quickKey = (key: (typeof QUICK)[number]) => `admin.applications.quick${key[0]!.toUpperCase()}${key.slice(1)}`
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
        <div className="flex flex-col gap-1.5">
          <span className="text-xs text-secondary-text">{t('admin.applications.quickReasons')}</span>
          <div className="flex flex-wrap gap-2">
            {QUICK.map((key) => {
              const text = theirs(`${quickKey(key)}Text`)
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={reason === text}
                  onClick={() => setReason(text)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors',
                    reason === text ? 'bg-accent/10 text-accent ring-accent/30' : 'bg-primary-text/[0.05] text-primary-text ring-primary-text/10 hover:bg-primary-text/[0.09]',
                    focusRingClasses,
                  )}
                >
                  {t(quickKey(key))}
                </button>
              )
            })}
          </div>
        </div>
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
