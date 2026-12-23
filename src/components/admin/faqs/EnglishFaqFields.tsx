import { useTranslation } from 'react-i18next'
import type { FaqEnglish } from '../../../types/adminFaqs'
import { ADMIN_FAQ_ANSWER_MAX, ADMIN_FAQ_QUESTION_MAX } from '../../../utils/adminFaqsFormat'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'

interface EnglishFaqFieldsProps {
  value: FaqEnglish
  onChange: (value: FaqEnglish) => void
  disabled?: boolean
}

/** The question and answer the English store shows; folded until needed. */
export function EnglishFaqFields({ value, onChange, disabled }: EnglishFaqFieldsProps) {
  const { t } = useTranslation()
  return (
    <details className="rounded-xl border border-primary-text/10 px-4 py-3" open={Boolean(value.questionEn || value.answerEn) || undefined}>
      <summary className={cn('cursor-pointer rounded text-sm font-medium text-primary-text', focusRingClasses)}>{t('admin.products.formula.faq.language')}</summary>
      <div className="mt-3 flex flex-col gap-4">
        <p className="text-xs leading-5 text-secondary-text">{t('admin.products.formula.faq.languageHelp')}</p>
        <AdminField label={t('admin.products.formula.faq.questionEn')}>
          {({ id }) => <input id={id} dir="ltr" disabled={disabled} maxLength={ADMIN_FAQ_QUESTION_MAX} className={adminInputClass} value={value.questionEn} onChange={(event) => onChange({ ...value, questionEn: event.target.value })} />}
        </AdminField>
        <AdminField label={t('admin.products.formula.faq.answerEn')}>
          {({ id }) => <textarea id={id} dir="ltr" rows={4} disabled={disabled} maxLength={ADMIN_FAQ_ANSWER_MAX} className={cn(adminInputClass, 'h-auto resize-y py-2.5')} value={value.answerEn} onChange={(event) => onChange({ ...value, answerEn: event.target.value })} />}
        </AdminField>
      </div>
    </details>
  )
}
