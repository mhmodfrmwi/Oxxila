// Registers the admin partners-hub strings (namespace "partnerAdmin") without touching the shared i18n bootstrap.
import i18n from '../../../../i18n'
import ar from '../../../../i18n/locales/ar/partnerAdmin.json'
import en from '../../../../i18n/locales/en/partnerAdmin.json'

if (!i18n.hasResourceBundle('ar', 'partnerAdmin')) {
  i18n.addResourceBundle('ar', 'partnerAdmin', ar, true, true)
  i18n.addResourceBundle('en', 'partnerAdmin', en, true, true)
}
export const NS = 'partnerAdmin'
