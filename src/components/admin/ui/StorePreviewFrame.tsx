// src/components/admin/ui/StorePreviewFrame.tsx
import { EyeOff } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { I18nextProvider, useTranslation } from 'react-i18next'
import { LANGUAGE_META, type AppLanguage } from '../../../i18n'
import { getPreviewI18n } from '../../../i18n/previewInstance'
import { cn } from '../../../lib/cn'

interface StorePreviewFrameProps {
  /** Store path shown in the fake address bar (e.g. "/#contact"). */
  path: string
  children: ReactNode
  /** Draw the content in this store language (defaults to the admin's language). */
  locale?: AppLanguage
  /**
   * Lay the content out at this desktop width, then shrink it to fit the frame,
   * so narrow previews still show the real desktop layout.
   */
  virtualWidth?: number
  /** Dim the content and say it's hidden on the store. */
  hidden?: boolean
  hiddenLabel?: ReactNode
  className?: string
  bodyClassName?: string
  /** Store theme to draw the content in (default: the store's light theme). */
  theme?: 'light' | 'dark'
}

/** Fake browser window that renders real storefront components in the store's light theme. */
export function StorePreviewFrame({
  path,
  children,
  locale,
  virtualWidth,
  hidden = false,
  hiddenLabel,
  className,
  bodyClassName,
  theme = 'light',
}: StorePreviewFrameProps) {
  const { i18n } = useTranslation()
  const language: AppLanguage = locale ?? (i18n.language.startsWith('ar') ? 'ar' : 'en')
  const previewI18n = getPreviewI18n(i18n, language)
  const origin = typeof window !== 'undefined' ? window.location.origin : ''

  const bodyRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)

  useLayoutEffect(() => {
    if (!virtualWidth || !bodyRef.current) return
    const node = bodyRef.current
    const update = () => setZoom(Math.min(1, node.clientWidth / virtualWidth))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [virtualWidth])

  const content = (
    <I18nextProvider i18n={previewI18n}>
      <div
        dir={LANGUAGE_META[language].dir}
        lang={language}
        // Dark: re-scope the store tokens to the dark theme inside the (light) preview body.
        {...(theme === 'dark' ? { 'data-theme': 'dark', className: 'min-h-full bg-background text-primary-text' } : {})}
      >
        {children}
      </div>
    </I18nextProvider>
  )

  return (
    <div className={cn('relative overflow-hidden rounded-2xl border border-primary-text/10 shadow-sm', className)}>
      <div className="flex items-center gap-2 border-b border-primary-text/10 bg-primary-text/[0.04] px-3 py-2" aria-hidden>
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <span dir="ltr" className="ms-2 truncate rounded-md bg-primary-text/[0.06] px-2 py-0.5 text-[0.6875rem] text-secondary-text">
          {origin}
          {path}
        </span>
      </div>

      <div ref={bodyRef} className={cn('storefront-preview overflow-y-auto', bodyClassName)} inert>
        {virtualWidth ? (
          <div style={{ width: virtualWidth, zoom }}>{content}</div>
        ) : (
          content
        )}
      </div>

      {hidden ? (
        <div className="absolute inset-x-0 top-[2.0625rem] bottom-0 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary-text/10 bg-card px-3.5 py-1.5 text-xs font-medium text-primary-text shadow-sm">
            <EyeOff size={14} aria-hidden />
            {hiddenLabel}
          </span>
        </div>
      ) : null}
    </div>
  )
}
