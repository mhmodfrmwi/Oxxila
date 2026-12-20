import { useTranslation } from 'react-i18next'
import { HOME_PATH } from '../config/routes'
import { useToast } from '../context/ToastContext'
import type { PartnerDiscount } from '../types/partnerHub'
import { discountLabel } from '../utils/partnerHub'

/** Copy the code, or send it: the phone's share sheet, else the ready message on the clipboard. */
export function usePartnerShare(code: string, discount: PartnerDiscount) {
  const { t } = useTranslation('hub')
  const toast = useToast()

  async function copyText(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(done)
    } catch {
      toast.error(t('share.failed'))
    }
  }

  const copy = () => copyText(code, t('share.codeCopied'))

  async function share() {
    const url = `${window.location.origin}${HOME_PATH}?ref=${code}`
    const text = t('share.message', { code, discount: discountLabel(t, discount) })
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ text, url })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    await copyText(`${text}\n${url}`, t('share.messageCopied'))
  }

  return { copy, share }
}
