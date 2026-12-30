import type { EnabledPaymentGateway } from '../api/orders'

const MAX_WAIT_MS = 1000
let gateways: EnabledPaymentGateway[] = []

/**
 * Waits a moment for the payment methods asked for with the page (src/boot/earlyCheckout.js), so checkout opens
 * with the form itself. The answer stays where it is: the page picks it up, with the governorates, as it loads.
 */
export const prepareCheckout = () =>
  Promise.race([
    window.__earlyAnswers?.['/payments/gateways/enabled']?.then((answer) => {
      gateways = (answer?.data as EnabledPaymentGateway[] | undefined) ?? []
    }),
    new Promise<void>((resolve) => setTimeout(resolve, MAX_WAIT_MS)),
  ])

/** The payment methods that arrived before the app did, for the first opening of checkout only. */
export function takeEarlyGateways() {
  const early = gateways
  gateways = []
  return early
}
