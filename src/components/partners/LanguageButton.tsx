import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LANGUAGE_META, switchLanguage } from '../../i18n'
import { cn } from '../../lib/cn'

/** Switches to the other language. */
export function LanguageButton({ className }: { className?: string }) {
  const { i18n } = useTranslation()
  const other = i18n.language.startsWith('ar') ? 'en' : 'ar'
  return (
    <button type="button" lang={other} onClick={() => void switchLanguage(other)} className={cn('pp-linkbtn inline-flex items-center gap-2', className)}>
      <Languages size={17} strokeWidth={1.7} aria-hidden />
      {LANGUAGE_META[other].nativeLabel}
    </button>
  )
}
