import { useTranslation } from 'react-i18next'

/** «من يومين»: how long ago, in whole days. */
export function useApplicationAge() {
  const { t } = useTranslation('hub')
  return (value: string) => {
    const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000))
    if (days === 0) return t('admin.applications.ageToday')
    if (days === 1) return t('admin.applications.ageYesterday')
    if (days === 2) return t('admin.applications.ageTwo')
    return t(days <= 10 ? 'admin.applications.ageFew' : 'admin.applications.ageMany', { count: days })
  }
}
