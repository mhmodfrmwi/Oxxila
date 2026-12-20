// Partners sign in with a store account, so someone without one gets the registration link first.
import { Copy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { REGISTER_PATH } from '../../../config/routes'
import { useToast } from '../../../context/ToastContext'
import { AdminButton } from '../ui/AdminButton'

export function NoStoreAccount({ email }: { email?: string }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  return (
    <div role="status" className="flex flex-col items-start gap-3 rounded-xl bg-accent/5 px-4 py-3.5 text-sm">
      <p className="leading-6 text-primary-text">{t(email ? 'admin.add.needAccountFor' : 'admin.add.needAccount', { email })}</p>
      <AdminButton
        variant="secondary"
        size="sm"
        onClick={() => void navigator.clipboard.writeText(`${window.location.origin}${REGISTER_PATH}`).then(() => toast.success(t('admin.applications.linkCopied')))}
      >
        <Copy size={15} aria-hidden />
        {t('admin.add.copyRegister')}
      </AdminButton>
    </div>
  )
}
