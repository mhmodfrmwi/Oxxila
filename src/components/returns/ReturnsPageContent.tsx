// src/components/returns/ReturnsPageContent.tsx
import { zoneName } from '../../utils/zoneName'
import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate } from 'react-router-dom'
import { RETURNS_HISTORY_PATH, SHOP_PATH } from '../../config/routes'
import { useReturnsPage } from '../../hooks/useReturnsPage'
import { cn } from '../../lib/cn'
import { formatCartPrice } from '../../utils/formatProductPrice'
import {
  PRODUCT_IMAGE_PLACEHOLDER,
  resolveProductImageUrl,
} from '../../utils/productImage'
import { FormMessage } from '../auth/FormMessage'
import { Footer } from '../landing/footer/Footer'
import { Button } from '../ui/Button'
import { focusRingClasses } from '../ui/interactionStyles'
import { InputField } from '../ui/InputField'
import { SelectField } from '../ui/SelectField'
import { TextAreaField } from '../ui/TextAreaField'
import chevronDownIcon from '../../assets/returns/chevron-down.png'
import helpEligibilityIcon from '../../assets/returns/help-eligibility.png'
import helpInternationalIcon from '../../assets/returns/help-international.png'
import helpMedicalIcon from '../../assets/returns/help-medical.png'
import uploadPhotoIcon from '../../assets/returns/upload-photo.png'
import { MaskIcon } from '../ui/MaskIcon'
import { ReturnsStepper } from './ReturnsStepper'

const HELP_LINKS = [
  { key: 'eligibility', icon: helpEligibilityIcon, width: 17, height: 17 },
  { key: 'international', icon: helpInternationalIcon, width: 17, height: 17 },
  { key: 'medical', icon: helpMedicalIcon, width: 14, height: 18 },
] as const

function ReturnsSkeleton() {
  return (
    <div className="returns-layout" aria-hidden>
      <div className="h-80 animate-pulse rounded-2xl bg-surface-muted" />
      <div className="h-80 animate-pulse rounded-2xl bg-surface-muted" />
      <div className="h-80 animate-pulse rounded-2xl bg-surface-muted" />
    </div>
  )
}

interface ReturnsPageContentProps {
  /** Rendered inside the account settings tab — no page container/footer. */
  embedded?: boolean
}

export function ReturnsPageContent({ embedded = false }: ReturnsPageContentProps) {
  const { t } = useTranslation()
  const proofInputId = useId()
  const proofInputRef = useRef<HTMLInputElement>(null)
  const {
    isAuthenticated,
    loginPath,
    loading,
    loadError,
    orders,
    ordersByDate,
    expandedDates,
    focusedOrderId,
    toggleDate,
    shortOrderCode,
    selectedOrderId,
    selectedItems,
    toggleItem,
    updateItemQuantity,
    reason,
    setReason,
    reasonOptions,
    note,
    setNote,
    proofImages,
    proofRequired,
    handleProofFiles,
    removeProofFile,
    pickup,
    updatePickupField,
    pickupErrors,
    governorates,
    districts,
    hasDistricts,
    useSavedAddress,
    handleUseSavedAddress,
    savedAddressLabel,
    hasSavedAddress,
    submitting,
    submitted,
    handleSubmit,
  } = useReturnsPage()

  // Deep link (`?order=`): bring the pre-selected order into view once it renders.
  useEffect(() => {
    if (loading || !focusedOrderId) return
    document
      .getElementById(`returns-order-${focusedOrderId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [loading, focusedOrderId])

  if (!isAuthenticated) {
    return <Navigate to={loginPath} replace />
  }

  return (
    <>
      <div className={cn('returns-page', embedded ? 'returns-page--embedded' : 'container-content')}>
        <ReturnsStepper currentStep={submitted ? 'approval' : 'request'} />

        {loadError && (
          <div className="mb-6">
            <FormMessage message={loadError} />
          </div>
        )}

        {submitted && (
          <div className="mb-6 space-y-3">
            <FormMessage message={t('returns.submitSuccessDetail')} type="success" />
            <Link
              to={RETURNS_HISTORY_PATH}
              className={cn(
                'inline-flex text-sm font-medium text-link underline-offset-2 hover:underline',
                focusRingClasses,
              )}
            >
              {t('returns.viewHistory')}
            </Link>
          </div>
        )}

        {loading ? (
          <ReturnsSkeleton />
        ) : orders.length === 0 ? (
          <div className="returns-empty">
            <h2>{t('returns.emptyTitle')}</h2>
            <p>{t('returns.emptyMessage')}</p>
            <div className="mt-5">
              <Link
                to={SHOP_PATH}
                className={cn(
                  'inline-flex min-h-11 items-center justify-center rounded-xl bg-button-primary px-6 text-sm font-medium text-on-emphasis',
                  focusRingClasses,
                )}
              >
                {t('returns.browseShop')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="returns-layout">
            <section className="returns-panel" aria-labelledby="returns-select-title">
              <div className="returns-panel-header">
                <h2 id="returns-select-title" className="returns-panel-title">
                  {t('returns.selectItems')}
                </h2>
                <p className="returns-panel-subtitle">
                  {selectedOrderId
                    ? t('returns.selectItemsSubtitleOrder', {
                        order: shortOrderCode(selectedOrderId),
                      })
                    : t('returns.selectItemsSubtitle')}
                </p>
              </div>

              {pickupErrors.items && (
                <p className="text-xs text-support-error" role="alert">
                  {pickupErrors.items}
                </p>
              )}

              <div className="returns-order-list">
                {ordersByDate.map(([dateKey, dateOrders]) => {
                  const expanded = expandedDates[dateKey] ?? false
                  return (
                    <div
                      key={dateKey}
                      className={cn(
                        'returns-order-group',
                        expanded && 'returns-order-group--open',
                      )}
                    >
                      <button
                        type="button"
                        className={cn('returns-order-group-toggle', focusRingClasses)}
                        onClick={() => toggleDate(dateKey)}
                        aria-expanded={expanded}
                      >
                        <span dir="ltr">{dateKey}</span>
                        <MaskIcon
                          src={chevronDownIcon}
                          width={11}
                          height={7}
                          className={cn(
                            'returns-order-group-chevron',
                            expanded && 'returns-order-group-chevron--open',
                          )}
                        />
                      </button>

                      {expanded && (
                        <div className="returns-order-group-body">
                          {dateOrders.map((order) =>
                            order.items.map((item) => {
                              const selectedQty = selectedItems[item.orderItemId] ?? 0
                              const selected = selectedQty > 0
                              const disabled =
                                item.returnableQuantity <= 0 ||
                                (Boolean(selectedOrderId) &&
                                  selectedOrderId !== order._id &&
                                  !selected)
                              const imageSrc =
                                resolveProductImageUrl(item.image) ||
                                PRODUCT_IMAGE_PLACEHOLDER

                              return (
                                <article
                                  key={`${order._id}-${item.orderItemId}`}
                                  id={
                                    item === order.items[0]
                                      ? `returns-order-${order._id}`
                                      : undefined
                                  }
                                  className={cn(
                                    'returns-item-card',
                                    selected && 'returns-item-card--selected',
                                    disabled && 'returns-item-card--disabled',
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    className="returns-item-check"
                                    checked={selected}
                                    disabled={disabled}
                                    onChange={() =>
                                      toggleItem(
                                        order._id,
                                        item.orderItemId,
                                        item.returnableQuantity,
                                      )
                                    }
                                    aria-label={t('returns.selectProduct', {
                                      name: item.name,
                                    })}
                                  />
                                  <img
                                    src={imageSrc}
                                    alt=""
                                    className="returns-item-image"
                                    loading="lazy"
                                    onError={(event) => {
                                      event.currentTarget.src = PRODUCT_IMAGE_PLACEHOLDER
                                    }}
                                  />
                                  <div className="min-w-0">
                                    <p className="returns-item-name">{item.name}</p>
                                    <p className="returns-item-price">
                                      {formatCartPrice(item.price)}
                                    </p>
                                    {selected && item.returnableQuantity > 1 && (
                                      <div className="returns-item-qty">
                                        <button
                                          type="button"
                                          aria-label={t('returns.decreaseQty')}
                                          onClick={() =>
                                            updateItemQuantity(
                                              item.orderItemId,
                                              selectedQty - 1,
                                              item.returnableQuantity,
                                            )
                                          }
                                        >
                                          −
                                        </button>
                                        <span>{selectedQty}</span>
                                        <button
                                          type="button"
                                          aria-label={t('returns.increaseQty')}
                                          onClick={() =>
                                            updateItemQuantity(
                                              item.orderItemId,
                                              selectedQty + 1,
                                              item.returnableQuantity,
                                            )
                                          }
                                        >
                                          +
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </article>
                              )
                            }),
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <aside className="returns-assistance" aria-label={t('returns.needAssistance')}>
                <h3 className="returns-assistance-title">{t('returns.needAssistance')}</h3>
                <ul className="returns-assistance-list">
                  {HELP_LINKS.map((link) => (
                    <li key={link.key}>
                      <span>
                        <MaskIcon src={link.icon} width={link.width} height={link.height} frame={18} />
                        {t(`returns.help.${link.key}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              </aside>
            </section>

            <section className="returns-panel" aria-labelledby="returns-reason-title">
              <div className="returns-panel-header">
                <h2 id="returns-reason-title" className="returns-panel-title">
                  {t('returns.reasonTitle')}
                </h2>
                <p className="returns-panel-subtitle">{t('returns.reasonSubtitle')}</p>
              </div>

              <div className="returns-form-stack">
                <SelectField
                  label={t('returns.selectReason')}
                  name="reason"
                  value={reason}
                  onChange={(event) =>
                    setReason(event.target.value as typeof reason)
                  }
                  error={pickupErrors.reason}
                  required
                  className="returns-select"
                >
                  <option value="" disabled>
                    {t('returns.reasonPlaceholder')}
                  </option>
                  {reasonOptions.map((option) => (
                    <option key={option} value={option}>
                      {t(`returns.reasons.${option}`)}
                    </option>
                  ))}
                </SelectField>

                <TextAreaField
                  label={t('returns.medicalNote')}
                  name="note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t('returns.medicalNotePlaceholder')}
                  className="returns-textarea"
                />

                <div>
                  <span className="returns-field-label">
                    {t('returns.clinicalProof')}
                    {proofRequired ? ` *` : ''}
                  </span>
                  <input
                    ref={proofInputRef}
                    id={proofInputId}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(event) => {
                      handleProofFiles(event.target.files)
                      event.target.value = ''
                    }}
                  />
                  <button
                    type="button"
                    className={cn('returns-upload', focusRingClasses)}
                    onClick={() => proofInputRef.current?.click()}
                  >
                    <img src={uploadPhotoIcon} alt="" width={36} height={37} className="returns-upload-icon" />
                    <span className="returns-upload-title">{t('returns.uploadTitle')}</span>
                    <span className="returns-upload-hint">{t('returns.uploadHint')}</span>
                  </button>
                  {pickupErrors.proofImages && (
                    <p className="mt-2 text-xs text-support-error" role="alert">
                      {pickupErrors.proofImages}
                    </p>
                  )}
                  {proofImages.length > 0 && (
                    <ul className="returns-proof-list">
                      {proofImages.map((file, index) => (
                        <li key={`${file.name}-${index}`} className="returns-proof-chip">
                          <span className="truncate">{file.name}</span>
                          <button
                            type="button"
                            onClick={() => removeProofFile(index)}
                            aria-label={t('returns.removeImage')}
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            <section className="returns-panel" aria-labelledby="returns-pickup-title">
              <div className="returns-panel-header">
                <h2 id="returns-pickup-title" className="returns-panel-title">
                  {t('returns.pickupTitle')}
                </h2>
                <p className="returns-panel-subtitle">{t('returns.pickupSubtitle')}</p>
              </div>

              <div className="returns-pickup-card">
                <span className="returns-field-label">{t('returns.pickupAddress')}</span>

                <div className="returns-pickup-row">
                  <SelectField
                    label={t('returns.city')}
                    name="governorateId"
                    value={pickup.governorateId}
                    onChange={(event) =>
                      updatePickupField('governorateId', event.target.value)
                    }
                    error={pickupErrors.governorateId}
                    required
                    className="returns-select"
                  >
                    <option value="" disabled>
                      {t('returns.cityPlaceholder')}
                    </option>
                    {governorates.map((governorate) => (
                      <option key={governorate._id} value={governorate._id}>
                        {zoneName(governorate.name)}
                      </option>
                    ))}
                  </SelectField>

                  <SelectField
                    label={t('returns.community')}
                    name="districtId"
                    value={pickup.districtId}
                    onChange={(event) =>
                      updatePickupField('districtId', event.target.value)
                    }
                    error={pickupErrors.districtId}
                    required
                    disabled={!pickup.governorateId}
                    className="returns-select"
                  >
                    <option value="" disabled>
                      {t('returns.communityPlaceholder')}
                    </option>
                    {hasDistricts ? (
                      <>
                        {districts.map((district) => (
                          <option key={district._id} value={district._id}>
                            {zoneName(district.name)}
                          </option>
                        ))}
                        <option value="other">{t('returns.otherDistrict')}</option>
                      </>
                    ) : (
                      <option value="other">{t('returns.otherDistrict')}</option>
                    )}
                  </SelectField>
                </div>

                <InputField
                  label={t('returns.address')}
                  name="addressLine"
                  value={pickup.addressLine}
                  onChange={(event) =>
                    updatePickupField('addressLine', event.target.value)
                  }
                  placeholder={t('returns.addressPlaceholder')}
                  error={pickupErrors.addressLine}
                  required
                  className="returns-input"
                />
              </div>

              {hasSavedAddress && (
                <label className="returns-saved-address">
                  <input
                    type="checkbox"
                    checked={useSavedAddress}
                    onChange={(event) =>
                      handleUseSavedAddress(event.target.checked)
                    }
                  />
                  <span>
                    {t('returns.shipTo')}{' '}
                    <span className="returns-saved-address-value">
                      “{savedAddressLabel}”
                    </span>
                  </span>
                </label>
              )}

              <Button
                type="button"
                variant="primary"
                fullWidth
                className="returns-submit-btn"
                disabled={submitting}
                onClick={() => void handleSubmit()}
              >
                {submitting ? t('returns.submitting') : t('returns.submit')}
              </Button>
            </section>
          </div>
        )}
      </div>

      {!embedded && <Footer />}
    </>
  )
}
