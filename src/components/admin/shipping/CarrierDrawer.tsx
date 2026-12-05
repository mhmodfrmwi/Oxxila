// src/components/admin/shipping/CarrierDrawer.tsx
import { Loader2 } from 'lucide-react'
import { useCallback, useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useCarrierCoverage } from '../../../hooks/useCarrierCoverage'
import {
  useCarrierForm,
  type CarrierDrawerMode,
} from '../../../hooks/useCarrierForm'
import { cn } from '../../../lib/cn'
import type { AdminCarrierRow, AdminCarrierType } from '../../../types/adminShipping'
import { focusRingClasses } from '../../ui/interactionStyles'
import { BostaPickupsPanel } from './BostaPickupsPanel'
import { AuditMeta } from '../ui/AuditMeta'
import { Drawer } from '../ui/Drawer'
import { EmptyState } from '../ui/EmptyState'
import { Select } from '../ui/Select'
import { adminButtonClasses } from '../ui/adminButtonStyles'

interface CarrierDrawerProps {
  open: boolean
  mode: CarrierDrawerMode
  carrier: AdminCarrierRow | null
  onClose: () => void
  onSaved: (carrier: AdminCarrierRow) => void
}

const fieldClass = cn(
  'w-full rounded-xl border border-primary-text/10 bg-card px-[13.6px] py-[10.4px]',
  'text-sm text-primary-text placeholder:text-primary-text/40',
  'focus:outline-none focus:ring-2 focus:ring-accent/40',
  'disabled:cursor-not-allowed disabled:opacity-60',
)

const labelClass = 'block text-xs font-medium leading-4 text-primary-text/60'

/** Types offered in the drawer selector. API carriers remain supported when loaded from the backend. */
const SELECTABLE_CARRIER_TYPES: Exclude<AdminCarrierType, 'api'>[] = [
  'known',
  'internal',
]

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-support-error">{message}</p>
}

function DeliveryDaysFields({
  formId,
  form,
  fieldClass,
  labelClass,
  t,
}: {
  formId: string
  form: ReturnType<typeof useCarrierForm>
  fieldClass: string
  labelClass: string
  t: (key: string) => string
}) {
  return (
    <div>
      <p className={labelClass}>{t('admin.shipping.carriers.drawer.deliveryDays')}</p>
      <div className="mt-2 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <input
            id={`${formId}-deliveryDaysMin`}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={form.values.deliveryDaysMin}
            disabled={form.submitting}
            placeholder={t('admin.shipping.carriers.drawer.deliveryDaysMinPlaceholder')}
            onChange={(event) => form.setField('deliveryDaysMin', event.target.value)}
            className={fieldClass}
            aria-label={t('admin.shipping.carriers.drawer.deliveryDaysMin')}
          />
          <FieldError message={form.errors.deliveryDaysMin} />
        </div>
        <span className="shrink-0 text-sm text-primary-text/40" aria-hidden>
          —
        </span>
        <div className="min-w-0 flex-1">
          <input
            id={`${formId}-deliveryDaysMax`}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={form.values.deliveryDaysMax}
            disabled={form.submitting}
            placeholder={t('admin.shipping.carriers.drawer.deliveryDaysMaxPlaceholder')}
            onChange={(event) => form.setField('deliveryDaysMax', event.target.value)}
            className={fieldClass}
            aria-label={t('admin.shipping.carriers.drawer.deliveryDaysMax')}
          />
          <FieldError message={form.errors.deliveryDaysMax} />
        </div>
      </div>
      <p className="mt-2 text-[11px] text-primary-text/40">
        {t('admin.shipping.carriers.drawer.deliveryDaysHint')}
      </p>
      <FieldError message={form.errors.deliveryDays} />
    </div>
  )
}

export function CarrierDrawer({
  open,
  mode,
  carrier,
  onClose,
  onSaved,
}: CarrierDrawerProps) {
  const { t } = useTranslation()
  const formId = useId()

  const isApiCarrier =
    (mode === 'edit' && carrier?.type === 'api') || false

  const coverage = useCarrierCoverage({
    carrierId: mode === 'edit' && carrier ? carrier.id : null,
    enabled: open && !isApiCarrier,
  })
  const coverageRef = useRef(coverage)
  useEffect(() => {
    coverageRef.current = coverage
  })

  const handleSaved = useCallback(
    (row: AdminCarrierRow) => {
      void (async () => {
        if (
          mode === 'create' &&
          row.type !== 'api' &&
          coverageRef.current.hasPendingSelection
        ) {
          await coverageRef.current.saveForCarrier(row.id)
        }
        onSaved(row)
        onClose()
      })()
    },
    [mode, onClose, onSaved],
  )

  const form = useCarrierForm({
    open,
    mode,
    carrier,
    onSaved: handleSaved,
  })

  const showBostaPickups = mode === 'edit' && carrier?.type === 'api'
  const showCoverage = form.values.type !== 'api'
  const countrySelected = Boolean(coverage.selectedCountryId)
  const governoratesDisabled = !countrySelected || coverage.governoratesLoading

  const title =
    mode === 'create'
      ? t('admin.shipping.carriers.drawer.createTitle')
      : t('admin.shipping.carriers.drawer.editTitle')

  const footer = (
    <button
      type="submit"
      form={formId}
      disabled={form.submitting}
      className={cn(adminButtonClasses({ variant: 'primary', size: 'lg', fullWidth: true }))}
    >
      {form.submitting ? (
        <>
          <Loader2 size={13} className="animate-spin" aria-hidden />
          {t('admin.shipping.carriers.drawer.saving')}
        </>
      ) : (
        t('admin.shipping.carriers.drawer.save')
      )}
    </button>
  )

  return (
    <Drawer
      open={open}
      title={title}
      description={t('admin.shipping.carriers.drawer.subtitle')}
      onClose={() => {
        if (!form.submitting) onClose()
      }}
      width="settings"
      footer={footer}
    >
      <form
        id={formId}
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          void form.submit()
        }}
      >
        {form.submitError ? (
          <p
            className="rounded-xl border border-support-error/30 bg-support-error/10 px-4 py-3 text-sm text-support-error"
            role="alert"
          >
            {form.submitError}
          </p>
        ) : null}

        <div>
          <label className={labelClass} htmlFor={`${formId}-name`}>
            {t('admin.shipping.carriers.drawer.name')}
          </label>
          <input
            id={`${formId}-name`}
            type="text"
            value={form.values.name}
            disabled={form.submitting}
            onChange={(event) => form.setField('name', event.target.value)}
            className={cn(fieldClass, 'mt-2')}
          />
          <FieldError message={form.errors.name} />
        </div>

        <div>
          <label className={labelClass} htmlFor={`${formId}-code`}>
            {t('admin.shipping.carriers.drawer.code')}
          </label>
          <input
            id={`${formId}-code`}
            type="text"
            value={form.values.code}
            disabled={form.submitting || mode === 'edit'}
            title={
              mode === 'edit'
                ? t('admin.shipping.carriers.drawer.immutableHint')
                : undefined
            }
            onChange={(event) =>
              form.setField('code', event.target.value.toUpperCase())
            }
            className={cn(fieldClass, 'mt-2')}
            maxLength={10}
          />
          <FieldError message={form.errors.code} />
        </div>

        <div>
          <p className={labelClass}>{t('admin.shipping.carriers.drawer.type')}</p>
          {mode === 'edit' && form.values.type === 'api' ? (
            <div className="mt-2">
              <span
                className={cn(
                  'inline-flex rounded-full border border-accent/40 bg-[rgba(163,148,255,0.15)]',
                  'px-4 py-1.5 text-xs font-medium text-accent',
                  'cursor-not-allowed opacity-70',
                )}
                title={t('admin.shipping.carriers.drawer.immutableHint')}
              >
                {t('admin.shipping.method.types.api.label')}
              </span>
            </div>
          ) : (
            <div className="mt-2 flex gap-2">
              {SELECTABLE_CARRIER_TYPES.map((type) => {
                const active = form.values.type === type
                return (
                  <button
                    key={type}
                    type="button"
                    disabled={form.submitting || mode === 'edit'}
                    title={
                      mode === 'edit'
                        ? t('admin.shipping.carriers.drawer.immutableHint')
                        : undefined
                    }
                    onClick={() => form.setType(type)}
                    className={cn(
                      'rounded-full border px-4 py-1.5 text-xs font-medium transition-colors',
                      focusRingClasses,
                      active
                        ? 'border-accent/40 bg-[rgba(163,148,255,0.15)] text-accent'
                        : 'border-primary-text/10 bg-card text-primary-text/50 hover:text-primary-text/80',
                      (form.submitting || mode === 'edit') &&
                        'cursor-not-allowed opacity-70',
                    )}
                  >
                    {t(`admin.shipping.method.types.${type}.label`)}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {form.values.type === 'api' ? (
          <>
            <div>
              <label className={labelClass} htmlFor={`${formId}-apiKey`}>
                {t('admin.shipping.carriers.drawer.apiKey')}
              </label>
              <input
                id={`${formId}-apiKey`}
                type="password"
                autoComplete="off"
                value={form.values.apiKey}
                disabled={form.submitting}
                placeholder={
                  mode === 'edit'
                    ? t('admin.shipping.carriers.drawer.apiKeyEditPlaceholder')
                    : undefined
                }
                onChange={(event) => form.setField('apiKey', event.target.value)}
                className={cn(fieldClass, 'mt-2')}
              />
              <FieldError message={form.errors.apiKey} />
            </div>
            <div>
              <label className={labelClass} htmlFor={`${formId}-apiBaseUrl`}>
                {t('admin.shipping.carriers.drawer.apiBaseUrl')}
              </label>
              <input
                id={`${formId}-apiBaseUrl`}
                type="text"
                value={form.values.apiBaseUrl}
                disabled={form.submitting}
                placeholder={t('admin.shipping.carriers.drawer.apiBaseUrlOptional')}
                onChange={(event) => form.setField('apiBaseUrl', event.target.value)}
                className={cn(fieldClass, 'mt-2')}
              />
            </div>
          </>
        ) : null}

        <DeliveryDaysFields
          formId={formId}
          form={form}
          fieldClass={fieldClass}
          labelClass={labelClass}
          t={t}
        />

        {showCoverage ? (
          <>
            <div>
              <label className={labelClass} htmlFor={`${formId}-country`}>
                {t('admin.shipping.carriers.drawer.country')}
              </label>
              <Select
                id={`${formId}-country`}
                value={coverage.selectedCountryId}
                disabled={
                  form.submitting ||
                  coverage.loading ||
                  coverage.countries.length === 0
                }
                onValueChange={(next) => coverage.setSelectedCountryId(next)}
                triggerClassName="mt-2"
                placeholder={t('admin.shipping.carriers.drawer.countryPlaceholder')}
                options={[
                  {
                    value: '',
                    label: t('admin.shipping.carriers.drawer.countryPlaceholder'),
                  },
                  ...coverage.countries.map((country) => ({
                    value: country.id,
                    label: country.name,
                  })),
                ]}
              />
            </div>

            <div
              className={cn(
                'flex flex-col gap-3',
                governoratesDisabled && 'opacity-60',
              )}
              aria-disabled={governoratesDisabled}
            >
              <p className="text-xs font-bold leading-4 text-secondary-text">
                {t('admin.shipping.carriers.drawer.coveredGovernorates')}
              </p>

              {coverage.error ? (
                <p className="text-xs text-support-error" role="alert">
                  {coverage.error}
                </p>
              ) : null}

              {coverage.loading || coverage.governoratesLoading ? (
                <p className="text-xs text-primary-text/40">
                  {t('admin.shipping.carriers.drawer.coverageLoading')}
                </p>
              ) : null}

              {!coverage.loading && coverage.countries.length === 0 ? (
                <EmptyState
                  bare
                  className="py-4"
                  title={t('admin.shipping.carriers.drawer.coverageEmpty')}
                />
              ) : null}

              {!coverage.loading &&
              coverage.countries.length > 0 &&
              !countrySelected ? (
                <p className="text-xs text-primary-text/40">
                  {t('admin.shipping.carriers.drawer.selectCountryFirst')}
                </p>
              ) : null}

              {!coverage.loading &&
              !coverage.governoratesLoading &&
              countrySelected &&
              coverage.governorates.length === 0 ? (
                <EmptyState
                  bare
                  className="py-4"
                  title={t('admin.shipping.carriers.drawer.coverageEmpty')}
                />
              ) : null}

              {!coverage.loading &&
              !coverage.governoratesLoading &&
              coverage.governorates.length > 0 ? (
                <div className="flex max-h-64 flex-wrap gap-1.5 overflow-y-auto pe-1">
                  {coverage.governorates.map((option) => {
                    const active = coverage.selectedIds.has(option.id)
                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={form.submitting || governoratesDisabled}
                        onClick={() => coverage.toggle(option.id)}
                        className={cn(
                          'rounded-md border px-[13px] py-[7px] text-xs transition-colors',
                          focusRingClasses,
                          active
                            ? 'border-[rgba(130,115,255,0.5)] bg-[rgba(130,115,255,0.2)] text-accent'
                            : 'border-border-subtle bg-[#1d1d2b] text-secondary-text hover:text-primary-text/80',
                          (form.submitting || governoratesDisabled) &&
                            'cursor-not-allowed',
                        )}
                      >
                        {option.name}
                      </button>
                    )
                  })}
                </div>
              ) : null}

              {mode === 'edit' && carrier ? (
                <>
                  {coverage.saveError ? (
                    <p className="text-xs text-support-error" role="alert">
                      {coverage.saveError}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    disabled={!coverage.dirty || coverage.saving || form.submitting}
                    onClick={() => void coverage.save()}
                    className={cn(
                      'inline-flex w-fit items-center gap-2 rounded-xl border border-accent/20 bg-[rgba(163,148,255,0.1)] px-4 py-2',
                      'text-xs font-bold text-accent',
                      'disabled:cursor-not-allowed disabled:opacity-50',
                      focusRingClasses,
                    )}
                  >
                    {coverage.saving ? (
                      <Loader2 size={12} className="animate-spin" aria-hidden />
                    ) : null}
                    {t('admin.shipping.carriers.drawer.coverageSave')}
                  </button>
                </>
              ) : null}
            </div>
          </>
        ) : null}

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-primary-text/10 bg-card p-4">
          <div>
            <p className="text-sm font-semibold text-primary-text">
              {t('admin.shipping.carriers.drawer.active')}
            </p>
            <p className="text-[0.6875rem] text-primary-text/40">
              {t('admin.shipping.carriers.drawer.activeHint')}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={form.values.isActive}
            aria-label={t('admin.shipping.carriers.drawer.active')}
            disabled={form.submitting}
            onClick={() => form.setField('isActive', !form.values.isActive)}
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors',
              focusRingClasses,
              form.values.isActive ? 'bg-accent' : 'bg-primary-text/15',
              form.submitting && 'cursor-not-allowed opacity-60',
            )}
          >
            <span
              className={cn(
                'absolute top-1 start-1 size-4 rounded-full bg-white shadow transition-transform',
                form.values.isActive && 'translate-x-5 rtl:-translate-x-5',
              )}
              aria-hidden
            />
          </button>
        </div>

        {mode === 'edit' ? (
          <AuditMeta audit={carrier?.audit ?? null} className="mt-2" />
        ) : null}
      </form>

      {showBostaPickups && carrier ? (
        <div className="mt-6 border-t border-primary-text/10 pt-6">
          <BostaPickupsPanel carrierId={carrier.id} />
        </div>
      ) : null}
    </Drawer>
  )
}
