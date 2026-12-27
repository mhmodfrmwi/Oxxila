import { useState } from 'react'
import { resendFailed } from '../../../../api/partnerEmails'
import { useToast } from '../../../../context/ToastContext'
import { errMsg, usePT } from '../hub/hooks'

/** Sends failed emails again and says how many went and how many need an address first. */
export function useResendFailed(done: () => void) {
  const { t } = usePT()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  async function resend(key: string, what: Parameters<typeof resendFailed>[0]) {
    setBusy(key)
    try {
      const { requeued = 0, needAddress = 0 } = (await resendFailed(what)).data ?? {}
      const left = needAddress ? t('emails.needAddress', { count: needAddress }) : undefined
      if (requeued) toast.success(t('emails.requeued', { count: requeued }), left)
      else toast.error(left ?? t('common.failed'))
      done()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(null)
    }
  }
  return { busy, resend }
}
