import { Navigate } from 'react-router-dom'
import { usePaymentCallbackPage } from '../../hooks/usePaymentCallbackPage'
import { Footer } from '../landing/footer/Footer'
import { PaymentCallbackView } from './PaymentCallbackView'

export function PaymentCallbackContent() {
  const {
    canView,
    loginPath,
    sessionId,
    status,
    orderId,
    totalPrice,
    handleRetry,
    handleGoHome,
  } = usePaymentCallbackPage()

  if (!canView) {
    return <Navigate to={loginPath} replace />
  }

  return (
    <>
      <PaymentCallbackView
        status={status}
        sessionId={sessionId}
        orderId={orderId}
        totalPrice={totalPrice}
        onRetry={handleRetry}
        onGoHome={handleGoHome}
      />
      <Footer />
    </>
  )
}
