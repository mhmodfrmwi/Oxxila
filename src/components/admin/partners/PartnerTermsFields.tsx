// src/components/admin/partners/PartnerTermsFields.tsx
import { useTranslation } from 'react-i18next'
import type { PartnerProgram, PartnerTerms } from '../../../types/partnerHub'
import { discountLabel } from '../../../utils/partnerHub'
import { AdminChoiceCards } from '../ui/AdminChoiceCards'
import { AdminField, AdminNumberInput } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'
import { AdminSwitch } from '../ui/AdminSwitch'
import { cn } from '../../../lib/cn'
import type { TermsForm } from './partnerTermsForm'

/** Level, code, what they see and their own rate: the same four choices wherever a partner is let in. */
export function PartnerTermsFields({ form, onChange, program, errors = {}, hideCode = false }: {
  form: TermsForm
  onChange: (patch: Partial<TermsForm>) => void
  program: PartnerProgram | null
  errors?: Partial<Record<keyof TermsForm, string>>
  /** Several people at once: each gets a code made from the name. */
  hideCode?: boolean
}) {
  const { t, i18n } = useTranslation('hub')
  const arabic = i18n.language.startsWith('ar')
  const tiers = program?.tiers ?? []
  const view: NonNullable<PartnerTerms['view']> = form.view
  return (
    <div className="flex flex-col gap-5">
      {tiers.length > 1 ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-primary-text">{t('admin.terms.level')}</span>
          <AdminChoiceCards
            aria-label={t('admin.terms.level')}
            value={form.tier || tiers[0]!.key}
            onChange={(tier) => onChange({ tier })}
            options={tiers.map((tier) => ({
              value: tier.key,
              title: arabic ? tier.nameAr : tier.nameEn,
              description: t('admin.terms.rateNow', { rate: tier.commissionRate }),
            }))}
          />
        </div>
      ) : null}
      {hideCode ? null : <AdminField
        label={t('admin.terms.code')}
        help={program ? t('admin.terms.codeHelp', { discount: discountLabel(t, program.discount) }) : undefined}
        error={errors.code}
      >
        {({ id, describedBy }) => (
          <input
            id={id}
            aria-describedby={describedBy}
            aria-invalid={errors.code ? true : undefined}
            value={form.code}
            onChange={(event) => onChange({ code: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })}
            placeholder={t('admin.applications.noCode')}
            maxLength={20}
            autoComplete="off"
            dir={form.code ? 'ltr' : undefined}
            className={cn(adminInputClass, 'font-semibold tracking-wider placeholder:font-normal placeholder:tracking-normal rtl:text-right')}
          />
        )}
      </AdminField>}
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-primary-text">{t('admin.terms.view')}</span>
        <AdminChoiceCards
          aria-label={t('admin.terms.view')}
          value={view}
          onChange={(next) => onChange({ view: next })}
          options={[
            { value: 'full', title: t('admin.terms.full'), description: t('admin.terms.fullText') },
            { value: 'sales', title: t('admin.terms.sales'), description: t('admin.terms.salesText') },
          ]}
        />
      </div>
      <div className="flex flex-col gap-3">
        <AdminSwitch
          checked={form.ownRate}
          onChange={(ownRate) => onChange({ ownRate })}
          label={t('admin.terms.ownRate')}
          description={t('admin.terms.ownRateText')}
        />
        {form.ownRate ? (
          <AdminField label={<span className="sr-only">{t('admin.terms.ownRate')}</span>} error={errors.rate}>
            {({ id, describedBy }) => (
              <AdminNumberInput id={id} aria-describedby={describedBy} min={1} max={100} suffix="%" value={form.rate} onValueChange={(rate) => onChange({ rate })} />
            )}
          </AdminField>
        ) : null}
      </div>
    </div>
  )
}
