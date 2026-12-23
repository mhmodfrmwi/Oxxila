import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { PButton, Ticked } from './ui'

const ITEMS = ['honest', 'claims', 'code', 'commission', 'content', 'pause'] as const

export function TermsDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('hub')
  const ref = useRef<HTMLDialogElement>(null)
  // The native dialog keeps focus inside, closes on Escape and returns focus to the button.
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      aria-label={t('terms.title')}
      className="m-auto w-[min(520px,calc(100vw-32px))] rounded-[var(--pp-r3,20px)] bg-[var(--pp-card)] p-0 text-[var(--pp-ink)] backdrop:bg-[rgba(38,26,84,.42)]"
    >
      <div className="p-7">
        <h2 className="pp-h3 !text-[22px]">{t('terms.title')}</h2>
        <ul className="mt-4 mb-6 flex flex-col gap-3">
          {ITEMS.map((id) => <li key={id}><Ticked>{t(`terms.items.${id}`)}</Ticked></li>)}
        </ul>
        <PButton full onClick={onClose}>{t('terms.close')}</PButton>
      </div>
    </dialog>
  )
}
