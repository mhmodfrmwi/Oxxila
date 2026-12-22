import { useTranslation } from 'react-i18next'
import { useToast } from '../../../context/ToastContext'

/** Copies a text and says so. */
export function useCopy() {
  const { t } = useTranslation('hub')
  const toast = useToast()
  return async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(done)
    } catch {
      toast.error(t('know.copyFailed'))
    }
  }
}
