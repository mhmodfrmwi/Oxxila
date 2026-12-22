import { useTranslation } from 'react-i18next'
import { usePartner } from '../components/partners/partnerContext'
import { useToast } from '../context/ToastContext'

/** Copy the code, or open the window with every way to share it (`qr` goes straight to the QR). */
export function usePartnerShare() {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const { shell, openShare } = usePartner()

  async function copy() {
    try {
      await navigator.clipboard.writeText(shell.code)
      toast.success(t('share.codeCopied'))
    } catch {
      toast.error(t('share.failed'))
    }
  }

  return { copy, share: () => openShare('ways'), qr: () => openShare('qr') }
}
