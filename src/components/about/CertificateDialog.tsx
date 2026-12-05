// src/components/about/CertificateDialog.tsx
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { optimizeImageUrl } from '../../utils/productImage'

interface CertificateDialogProps {
  open: boolean
  imageUrl: string
  title: string
  onClose: () => void
}

/** Full-size view of the certificate image (PDFs open in a new tab instead). */
export function CertificateDialog({ open, imageUrl, title, onClose }: CertificateDialogProps) {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            aria-label={t('actions.close', { defaultValue: 'Close' })}
            onClick={onClose}
          />
          <div className="relative max-h-full max-w-3xl overflow-auto rounded-2xl bg-card p-3 shadow-2xl">
            <button
              type="button"
              onClick={onClose}
              aria-label={t('actions.close', { defaultValue: 'Close' })}
              className="absolute end-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X size={18} aria-hidden />
            </button>
            <img
              src={optimizeImageUrl(imageUrl, 1600)}
              alt={title}
              className="block h-auto max-h-[80dvh] w-full rounded-xl object-contain"
            />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
