// The partner's social accounts: the form, its window, and the card that takes a page's place until they are there.
import { UserRoundCheck } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { savePartnerAccount } from '../../../api/partnerDash'
import { useToast } from '../../../context/ToastContext'
import { ApiError } from '../../../lib/api'
import type { SocialAccount } from '../../../types/partnerHub'
import { dashError } from '../../../utils/partnerDash'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../account/parts'
import { usePartner } from '../partnerContext'
import { Field, PButton, PDialog, SoftIcon } from '../ui'

const ROWS: { key: SocialAccount; icon: ReactNode; placeholder: string; required: boolean }[] = [
  { key: 'instagram', icon: <InstagramIcon size={19} />, placeholder: '@name', required: true },
  { key: 'facebook', icon: <FacebookIcon size={19} />, placeholder: 'https://www.facebook.com/…', required: true },
  { key: 'tiktok', icon: <TikTokIcon size={18} />, placeholder: '@name', required: false },
]

export function AccountsForm({ onDone, onCancel }: { onDone: () => void; onCancel?: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const { shell, update } = usePartner()
  const [values, setValues] = useState<Record<SocialAccount, string>>({ instagram: shell.social.instagram, facebook: shell.social.facebook, tiktok: shell.social.tiktok ?? '' })
  const [errors, setErrors] = useState<Partial<Record<SocialAccount | 'all', string>>>({})
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const next: typeof errors = {}
    for (const row of ROWS) if (row.required && !values[row.key].trim()) next[row.key] = t('setup.required')
    setErrors(next)
    if (Object.keys(next).length) return
    setBusy(true)
    try {
      const saved = (await savePartnerAccount({ instagram: values.instagram.trim(), facebook: values.facebook.trim(), tiktok: values.tiktok.trim() })).data!
      update({ social: { instagram: saved.instagram, facebook: saved.facebook, tiktok: saved.tiktok, missing: saved.missing } })
      toast.success(t('setup.saved'))
      onDone()
    } catch (error) {
      const field = error instanceof ApiError ? (error.details?.field as SocialAccount | undefined) : undefined
      setErrors({ [field ?? 'all']: dashError(t, error, i18n.language) })
      setBusy(false)
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-3.5">
      {ROWS.map((row) => (
        <div key={row.key} className="flex items-start gap-3">
          <span className="mt-[27px] flex size-11 flex-none items-center justify-center rounded-[var(--pp-r2,14px)] bg-[var(--pp-tint)] text-[var(--pp-link)]">{row.icon}</span>
          <Field
            wrapClassName="min-w-0 flex-1"
            label={t(`pAcc.${row.key}`)}
            optional={!row.required}
            ltr
            maxLength={300}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={row.placeholder}
            hint={row.key === 'facebook' ? t('setup.facebookHint') : undefined}
            value={values[row.key]}
            error={errors[row.key]}
            onChange={(e) => {
              const value = e.target.value
              setValues((v) => ({ ...v, [row.key]: value }))
              setErrors((x) => ({ ...x, [row.key]: undefined, all: undefined }))
            }}
          />
        </div>
      ))}
      {errors.all ? <p role="alert" className="pp-alert">{errors.all}</p> : null}
      <div className="flex flex-wrap gap-2">
        <PButton type="submit" className="flex-1" loading={busy}>{t('setup.save')}</PButton>
        {onCancel ? <PButton kind="l" onClick={onCancel}>{t('setup.later')}</PButton> : null}
      </div>
    </form>
  )
}

export function AccountsDialog({ onClose, onDone }: { onClose: () => void; onDone?: () => void }) {
  const { t } = useTranslation('hub')
  return (
    <PDialog title={t('setup.dialogTitle')} lead={t('setup.dialogText')} onClose={onClose}>
      <AccountsForm onDone={onDone ?? onClose} onCancel={onClose} />
    </PDialog>
  )
}

/** In place of a page that needs the accounts: the form itself, and the page comes as soon as it is saved. */
export function AccountsGate() {
  const { t } = useTranslation('hub')
  return (
    <section className="pp-card mx-auto w-full max-w-[560px]">
      <div className="mb-4 flex items-start gap-3">
        <SoftIcon icon={UserRoundCheck} on size={44} />
        <div className="min-w-0">
          <h2 className="pp-h2">{t('setup.gateTitle')}</h2>
          <p className="pp-m">{t('setup.dialogText')}</p>
        </div>
      </div>
      <AccountsForm onDone={() => undefined} />
    </section>
  )
}
