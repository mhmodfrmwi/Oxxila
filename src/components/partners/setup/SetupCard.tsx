// On top of every dashboard page until it is done: the social accounts first, then somewhere to receive the money.
import { UserRoundCheck, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { STORAGE_KEYS } from '../../../config/storage'
import { MethodDialog } from '../MoneyDialogs'
import { usePartner } from '../partnerContext'
import { Banner, PButton } from '../ui'
import { AccountsDialog } from './Accounts'

const put = () => {
  try {
    sessionStorage.setItem(STORAGE_KEYS.partnerPayLater, '1')
  } catch {
    /* it only shows again on the next page */
  }
}
const isPut = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.partnerPayLater) === '1'
  } catch {
    return false
  }
}

export function SetupCard() {
  const { t } = useTranslation('hub')
  const { shell, update } = usePartner()
  const [open, setOpen] = useState<'' | 'accounts' | 'pay'>('')
  const [later, setLater] = useState(isPut)
  if (shell.suspended) return null
  const missing = shell.social.missing ?? []
  if (missing.length) {
    return (
      <>
        <Banner tone="wa" icon={UserRoundCheck} title={t('setup.title')} actions={<PButton onClick={() => setOpen('accounts')}>{t('setup.cta')}</PButton>}>
          {t('setup.text', { list: missing.map((x) => t(`pAcc.${x}`)).join(t('setup.and')) })}
        </Banner>
        {open === 'accounts' ? <AccountsDialog onClose={() => setOpen('')} /> : null}
      </>
    )
  }
  if (shell.hasPayout !== false || later) return null
  return (
    <>
      <Banner
        icon={Wallet}
        title={t('setup.payTitle')}
        actions={<><PButton size="sm" onClick={() => setOpen('pay')}>{t('setup.payCta')}</PButton><PButton size="sm" kind="g" onClick={() => { put(); setLater(true) }}>{t('setup.later')}</PButton></>}
      >
        {t('setup.payText')}
      </Banner>
      {open === 'pay' ? <MethodDialog onClose={() => setOpen('')} onAdded={() => { setOpen(''); update({ hasPayout: true }) }} /> : null}
    </>
  )
}
