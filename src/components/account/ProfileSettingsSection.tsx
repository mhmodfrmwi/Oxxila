// src/components/account/ProfileSettingsSection.tsx
import { Camera } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useProfilePage } from '../../hooks/useProfilePage'
import { cn } from '../../lib/cn'
import { FormMessage } from '../auth/FormMessage'
import { Button } from '../ui/Button'
import { InputField } from '../ui/InputField'
import { focusRingClasses } from '../ui/interactionStyles'
import { UserAvatar } from './UserAvatar'

function ProfileSkeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <div className="h-28 animate-pulse rounded-3xl bg-surface-muted" />
      <div className="grid gap-5 sm:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-14 animate-pulse rounded-xl bg-surface-muted" />
        ))}
      </div>
    </div>
  )
}

/** Profile tab of the account settings page: avatar + personal details. */
export function ProfileSettingsSection() {
  const { t } = useTranslation()
  const avatarInputId = useId()
  const {
    form,
    errors,
    avatar,
    avatarError,
    loading,
    submitting,
    uploadingAvatar,
    loadError,
    displayName,
    isDirty,
    resetForm,
    updateField,
    handleAvatarChange,
    handleSubmit,
    reloadProfile,
  } = useProfilePage()

  const avatarBusy = submitting || uploadingAvatar

  if (loading) return <ProfileSkeleton />

  if (loadError) {
    return (
      <div className="space-y-4" role="alert">
        <FormMessage message={loadError} />
        <Button type="button" variant="outline" onClick={() => void reloadProfile()}>
          {t('profile.retry')}
        </Button>
      </div>
    )
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit} noValidate>
      {/* Avatar card */}
      <div className="flex flex-col gap-4 rounded-3xl border border-border-subtle bg-input/40 p-5 sm:flex-row sm:items-center">
        <div className="relative self-start sm:self-auto">
          <UserAvatar
            name={displayName || t('profile.photoAlt')}
            src={avatar}
            size="lg"
            alt={displayName}
            loading={uploadingAvatar}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-serif text-base text-primary-text">{t('settings.photo.title')}</p>
          <p className="mt-1 text-xs text-secondary-text">{t('settings.photo.hint')}</p>
          {avatarError && (
            <div className="mt-3 max-w-md">
              <FormMessage message={avatarError} />
            </div>
          )}
        </div>
        <label
          htmlFor={avatarInputId}
          className={cn(
            'inline-flex cursor-pointer items-center justify-center gap-2 self-start rounded-full border border-border-subtle',
            'px-5 py-2.5 text-sm text-primary-text transition-colors hover:border-button-primary hover:text-accent sm:self-auto',
            focusRingClasses,
            avatarBusy && 'pointer-events-none opacity-60',
          )}
        >
          <Camera size={16} aria-hidden />
          {uploadingAvatar ? t('profile.uploadingPhoto') : t('settings.photo.change')}
        </label>
        <input
          id={avatarInputId}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          className="sr-only"
          onChange={handleAvatarChange}
          disabled={avatarBusy}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          label={t('profile.fields.firstName')}
          name="firstName"
          autoComplete="given-name"
          placeholder={t('profile.fields.firstNamePlaceholder')}
          value={form.firstName}
          onChange={(event) => updateField('firstName', event.target.value)}
          error={errors.firstName}
          required
        />
        <InputField
          label={t('profile.fields.lastName')}
          name="lastName"
          autoComplete="family-name"
          placeholder={t('profile.fields.lastNamePlaceholder')}
          value={form.lastName}
          onChange={(event) => updateField('lastName', event.target.value)}
          error={errors.lastName}
        />
        <InputField
          label={t('profile.fields.email')}
          type="email"
          name="email"
          autoComplete="email"
          dir="ltr"
          placeholder={t('profile.fields.emailPlaceholder')}
          value={form.email}
          onChange={(event) => updateField('email', event.target.value)}
          error={errors.email}
          required
        />
        <InputField
          label={t('profile.fields.phone')}
          type="tel"
          name="phone"
          autoComplete="tel"
          inputMode="tel"
          dir="ltr"
          placeholder={t('profile.fields.phonePlaceholder')}
          value={form.phone}
          onChange={(event) => updateField('phone', event.target.value)}
          error={errors.phone}
        />
      </div>

      {/* Save bar — sticks to the bottom of the viewport while there are unsaved edits. */}
      <div
        className={cn(
          'flex flex-col-reverse gap-3 rounded-2xl border border-border-subtle bg-card p-3 sm:flex-row sm:items-center sm:justify-between sm:ps-5',
          isDirty && 'sticky bottom-4 z-10 shadow-lg',
        )}
      >
        <p className="text-sm text-secondary-text" aria-live="polite">
          {isDirty ? t('settings.unsaved') : t('settings.upToDate')}
        </p>
        <div className="flex gap-2">
          {isDirty && (
            <Button type="button" variant="ghost" pill onClick={resetForm} disabled={submitting}>
              {t('settings.discard')}
            </Button>
          )}
          <Button type="submit" pill disabled={!isDirty || submitting || uploadingAvatar}>
            {submitting ? t('profile.saving') : t('profile.saveChanges')}
          </Button>
        </div>
      </div>
    </form>
  )
}
