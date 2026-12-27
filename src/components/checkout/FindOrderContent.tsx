import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { findGuestOrder } from '../../api/orders'
import { ACCOUNT_ORDERS_PATH, LOGIN_PATH, trackOrderPath } from '../../config/routes'
import { useAuth } from '../../context/AuthContext'
import { ApiError } from '../../lib/api'
import { guestOrderIds, saveGuestKey } from '../../lib/guestAccess'
import { isValidContactPhone } from '../../utils/contactPhone'
import { orderReference } from '../../utils/orderTracking'
import { FormMessage } from '../auth/FormMessage'
import { Footer } from '../landing/footer/Footer'
import { Button } from '../ui/Button'
import { Heading } from '../ui/Heading'
import { InputField } from '../ui/InputField'

const linkClass = 'inline-flex min-h-11 items-center text-link underline underline-offset-4'

/** /track/order with no order chosen: an account's own list, or the order's number and phone. */
export function FindOrderContent() {
  const { t } = useTranslation()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [number, setNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [recent] = useState(() => guestOrderIds().slice(0, 5))

  if (isAuthenticated) return <Navigate to={ACCOUNT_ORDERS_PATH} replace />

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    if (!isValidContactPhone(phone)) return setError(t('checkout.payment.phoneInvalid'))
    setError(null)
    setBusy(true)
    try {
      const { data } = await findGuestOrder(number.trim(), phone.trim())
      if (!data) throw new ApiError('Order not found', 404)
      saveGuestKey('order', data.orderId, data.key)
      navigate(trackOrderPath(data.orderId))
    } catch (err) {
      const status = err instanceof ApiError ? err.statusCode : 0
      setError(t(status === 404 ? 'checkout.find.notFound' : status === 429 ? 'checkout.find.tooMany' : 'checkout.find.failed'))
      setBusy(false)
    }
  }

  return (
    <>
      <div className="container-content pb-12">
        <div className="mx-auto max-w-md">
          <Heading variant="page">{t('checkout.find.title')}</Heading>
          <p className="mt-2 text-secondary-text">{t('checkout.find.intro')}</p>

          <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)}>
            {error ? <FormMessage message={error} /> : null}
            <InputField label={t('checkout.find.number')} name="number" dir="ltr" autoComplete="off" value={number} onChange={(event) => setNumber(event.target.value)} required maxLength={30} />
            <p className="!mt-1 text-sm text-secondary-text">{t('checkout.find.numberHint')}</p>
            <InputField label={t('checkout.find.phone')} name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={phone} onChange={(event) => setPhone(event.target.value)} required maxLength={20} />
            <Button type="submit" variant="primary" pill fullWidth disabled={busy} aria-busy={busy || undefined}>{t('checkout.find.submit')}</Button>
          </form>

          {recent.length > 0 ? (
            <section className="mt-8">
              <h2 className="font-semibold text-primary-text">{t('checkout.find.recent')}</h2>
              <ul>
                {recent.map((id) => (
                  <li key={id}><Link to={trackOrderPath(id)} className={linkClass} dir="ltr">{orderReference(id)}</Link></li>
                ))}
              </ul>
            </section>
          ) : null}

          <p className="mt-6 text-secondary-text">
            {t('checkout.find.haveAccount')}{' '}
            <Link to={LOGIN_PATH} state={{ from: ACCOUNT_ORDERS_PATH }} className={linkClass}>{t('checkout.find.signIn')}</Link>
          </p>
        </div>
      </div>
      <Footer />
    </>
  )
}
