// src/components/admin/website-content/ContentSectionLayout.tsx
import { Eye, EyeOff, ExternalLink, Loader2, MapPin, Save, type LucideIcon } from 'lucide-react'
import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AppLanguage } from '../../../i18n'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminButton } from '../ui/AdminButton'
import { AdminSwitch } from '../ui/AdminSwitch'
import { EmptyState } from '../ui/EmptyState'
import { GlassCard } from '../ui/GlassCard'
import { Skeleton } from '../ui/Skeleton'

const cardClass = 'flex flex-col gap-5 rounded-[var(--admin-radius-2xl)]'

/** "Visible" / "Hidden" pill for a storefront section. */
export function VisibilityPill({ enabled }: { enabled: boolean }) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-medium',
        enabled ? 'bg-support-success/12 text-support-success' : 'bg-primary-text/10 text-secondary-text',
      )}
    >
      {enabled ? <Eye size={12} aria-hidden /> : <EyeOff size={12} aria-hidden />}
      {enabled ? t('admin.websiteContent.visibility.visible') : t('admin.websiteContent.visibility.hidden')}
    </span>
  )
}

interface VisibilityCardProps {
  icon: LucideIcon
  title: string
  description: string
  /** Where the section appears on the store. */
  where: string
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
  disabled?: boolean
}

/** Card heading a section: what it is, where it shows, and its show/hide switch. */
export function VisibilityCard({ icon: Icon, title, description, where, enabled, onEnabledChange, disabled }: VisibilityCardProps) {
  const { t } = useTranslation()
  return (
    <GlassCard strong className={cardClass}>
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent" aria-hidden>
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-primary-text">{title}</h2>
            <VisibilityPill enabled={enabled} />
          </div>
          <p className="mt-0.5 text-sm leading-6 text-secondary-text">{description}</p>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-secondary-text">
            <MapPin size={12} aria-hidden />
            {where}
          </p>
        </div>
      </div>
      <div className="rounded-xl border border-primary-text/10 bg-primary-text/[0.03] px-3.5 py-3">
        <AdminSwitch
          checked={enabled}
          onChange={onEnabledChange}
          disabled={disabled}
          label={t('admin.websiteContent.visibility.switch')}
          description={enabled ? t('admin.websiteContent.visibility.onHint') : t('admin.websiteContent.visibility.offHint')}
        />
      </div>
    </GlassCard>
  )
}

interface ContentFormSectionProps {
  step?: number
  icon?: LucideIcon
  title: string
  description?: string
  /** Optional element on the heading's end side. */
  aside?: ReactNode
  children: ReactNode
  className?: string
}

/** A numbered block of fields. */
export function ContentFormSection({ step, icon: Icon, title, description, aside, children, className }: ContentFormSectionProps) {
  return (
    <GlassCard strong className={cn(cardClass, className)}>
      <div className="flex items-start gap-3">
        {Icon ? (
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent" aria-hidden>
            <Icon size={18} />
            {step ? (
              <span className="absolute -top-1.5 -end-1.5 flex size-5 items-center justify-center rounded-full bg-accent text-[0.625rem] font-semibold text-on-emphasis">
                {step}
              </span>
            ) : null}
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-primary-text">{title}</h2>
          {description ? <p className="mt-0.5 text-sm leading-6 text-secondary-text">{description}</p> : null}
        </div>
        {aside}
      </div>
      {children}
    </GlassCard>
  )
}

interface ContentSectionLayoutProps {
  loading: boolean
  /** Shown instead of the form when the first load failed. */
  loadError?: string | null
  onRetry?: () => void
  canEdit: boolean
  /** Form blocks (VisibilityCard + ContentFormSection …). */
  children: ReactNode
  /** Store pages to open from the preview card. */
  storeHref: string
  /** Preview content for the chosen store language. */
  preview: (locale: AppLanguage) => ReactNode
  previewNote?: ReactNode
  dirty: boolean
  saving: boolean
  error?: string | null
  /** Blocks saving (e.g. a required field is empty). */
  invalidReason?: string | null
  onSave: () => void
  onDiscard: () => void
}

/**
 * Shared shell for every Website Content tab: the form on one side, a sticky live
 * store preview (with EN / AR switch) and the save controls on the other.
 */
export function ContentSectionLayout({
  loading,
  loadError,
  onRetry,
  canEdit,
  children,
  storeHref,
  preview,
  previewNote,
  dirty,
  saving,
  error,
  invalidReason,
  onSave,
  onDiscard,
}: ContentSectionLayoutProps) {
  const { t, i18n } = useTranslation()
  const [locale, setLocale] = useState<AppLanguage>(i18n.language.startsWith('ar') ? 'ar' : 'en')
  const formId = useId()

  if (loading) {
    return (
      <div className="grid gap-[var(--admin-content-gap-tight)] xl:grid-cols-2" aria-busy>
        <div className="flex flex-col gap-[var(--admin-content-gap-tight)]">
          <Skeleton className="h-40 w-full rounded-[var(--admin-radius-2xl)]" />
          <Skeleton className="h-72 w-full rounded-[var(--admin-radius-2xl)]" />
        </div>
        <Skeleton className="h-96 w-full rounded-[var(--admin-radius-2xl)]" />
      </div>
    )
  }

  if (loadError) {
    return (
      <EmptyState
        title={t('admin.settings.loadErrorTitle')}
        description={loadError}
        action={
          onRetry ? (
            <AdminButton type="button" variant="secondary" onClick={onRetry}>
              {t('admin.settings.retry')}
            </AdminButton>
          ) : undefined
        }
      />
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canEdit || !dirty || invalidReason) return
    onSave()
  }

  return (
    // The preview holds real store forms, so only the fields sit inside <form>; Save points at it by id.
    <div className="grid items-start gap-[var(--admin-content-gap-tight)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <form id={formId} onSubmit={handleSubmit} noValidate className="min-w-0">
        <fieldset disabled={!canEdit || saving} className="flex min-w-0 flex-col gap-[var(--admin-content-gap-tight)]">
          {children}
        </fieldset>
      </form>

      <aside className="flex min-w-0 flex-col gap-[var(--admin-content-gap-tight)] xl:sticky xl:top-32">
        <GlassCard strong className={cn(cardClass, 'gap-4')}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent" aria-hidden>
                <Eye size={17} />
              </span>
              <div className="min-w-0">
                <h2 className="text-[0.95rem] leading-6 font-bold text-primary-text">{t('admin.websiteContent.preview.title')}</h2>
                <p className="text-xs text-secondary-text">{t('admin.websiteContent.preview.subtitle')}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div role="group" aria-label={t('admin.websiteContent.preview.language')} className="inline-flex rounded-lg bg-primary-text/[0.06] p-0.5">
                {(['en', 'ar'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={locale === code}
                    onClick={() => setLocale(code)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                      locale === code ? 'bg-card text-primary-text shadow-sm' : 'text-secondary-text hover:text-primary-text',
                      focusRingClasses,
                    )}
                  >
                    {code === 'en' ? 'EN' : 'ع'}
                  </button>
                ))}
              </div>
              <a
                href={storeHref}
                target="_blank"
                rel="noreferrer"
                className={cn('inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-accent hover:bg-accent/10', focusRingClasses)}
              >
                {t('admin.websiteContent.preview.open')}
                <ExternalLink size={12} aria-hidden />
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-3">{preview(locale)}</div>
          {previewNote ? <p className="text-xs leading-5 text-secondary-text">{previewNote}</p> : null}
        </GlassCard>

        {canEdit ? (
          <GlassCard strong className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--admin-radius-2xl)]">
            <p className="flex min-w-0 items-center gap-2 text-sm text-secondary-text" aria-live="polite">
              <span className={cn('size-2 shrink-0 rounded-full', dirty ? 'bg-support-warning' : 'bg-support-success')} aria-hidden />
              {invalidReason && dirty
                ? invalidReason
                : dirty
                  ? t('admin.websiteContent.save.unsaved')
                  : t('admin.websiteContent.save.allSaved')}
            </p>
            <div className="flex items-center gap-2">
              {dirty ? (
                <AdminButton type="button" variant="ghost" size="sm" onClick={onDiscard} disabled={saving}>
                  {t('admin.websiteContent.save.discard')}
                </AdminButton>
              ) : null}
              <AdminButton type="submit" form={formId} size="sm" disabled={saving || !dirty || Boolean(invalidReason)}>
                {saving ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Save size={15} aria-hidden />}
                {saving ? t('admin.websiteContent.save.saving') : t('admin.websiteContent.save.save')}
              </AdminButton>
            </div>
            {error ? (
              <p className="w-full text-xs text-support-error" role="alert">
                {error}
              </p>
            ) : null}
          </GlassCard>
        ) : null}
      </aside>
    </div>
  )
}
