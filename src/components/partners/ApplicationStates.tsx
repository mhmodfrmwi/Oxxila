// What a visitor sees on the apply link: sign in first, or applications are closed.
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { HOME_PATH, LOGIN_PATH, PARTNERS_APPLY_PATH, REGISTER_PATH } from '../../config/routes'
import { rememberReturnTo } from '../../utils/authReturnTo'
import { PhotoSplit } from './StorePage'
import { PLink, WhatsAppLink } from './ui'

/** Visitors sign in or register first; both bring them back to the form. */
export function AccountFirstView() {
  const { t } = useTranslation('hub')
  useEffect(() => rememberReturnTo(PARTNERS_APPLY_PATH), [])
  return (
    <PhotoSplit photo="serum" position="50% 40%">
      <h1 className="pp-h1">{t('signIn.title')}</h1>
      <p className="pp-m mt-1.5 mb-6 text-[16.5px]">{t('signIn.text')}</p>
      <div className="flex flex-wrap gap-2.5 max-sm:flex-col">
        <PLink to={REGISTER_PATH} size="lg">{t('signIn.register')}</PLink>
        <PLink to={LOGIN_PATH} state={{ from: PARTNERS_APPLY_PATH }} kind="l" size="lg">{t('signIn.login')}</PLink>
      </div>
    </PhotoSplit>
  )
}

/** Applications closed, or a paused partner account. */
export function NoticeView({ kind }: { kind: 'closed' | 'suspended' | 'adminAccount' }) {
  const { t } = useTranslation('hub')
  return (
    <PhotoSplit photo="drop" position="50% 40%">
      <h1 className="pp-h1">{t(`${kind}.title`)}</h1>
      <p className="pp-m mt-1.5 mb-6 text-[16.5px]">{t(`${kind}.text`)}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <PLink to={HOME_PATH}>{t('backToStore')}</PLink>
        {kind === 'suspended' ? <WhatsAppLink className="pp-strong">{t('help.whatsappShort')}</WhatsAppLink> : null}
      </div>
    </PhotoSplit>
  )
}
