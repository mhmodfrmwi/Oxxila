// Picks the proof of a transfer: a picture or a PDF, up to 10 MB.
import { FileCheck2, Paperclip, X } from 'lucide-react'
import { useId, useState } from 'react'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { usePT } from './hub/hooks'

const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_MB = 10

export function ReceiptField({ file, onChange }: { file: File | null; onChange: (file: File | null) => void }) {
  const { t } = usePT()
  const id = useId()
  const [problem, setProblem] = useState('')

  function pick(next: File | undefined) {
    if (!next) return
    const bad = !TYPES.includes(next.type) ? t('money.receiptType') : next.size > MAX_MB * 1024 * 1024 ? t('money.receiptBig', { max: MAX_MB }) : ''
    setProblem(bad)
    onChange(bad ? null : next)
  }

  return (
    <div className="grid gap-1.5 text-sm">
      <span className="font-medium text-primary-text">{t('money.receipt')}</span>
      <span className="flex items-center gap-2">
        <label htmlFor={id} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-primary-text/25 px-3 py-2.5 text-primary-text/80 focus-within:border-accent hover:border-accent">
          {file ? <FileCheck2 size={16} className="shrink-0 text-support-success" aria-hidden /> : <Paperclip size={16} className="shrink-0" aria-hidden />}
          <span className="truncate" dir="auto">{file?.name ?? t('money.receiptPick')}</span>
          <input id={id} type="file" accept={TYPES.join(',')} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {file && <button type="button" aria-label={t('money.receiptRemove')} title={t('money.receiptRemove')} onClick={() => onChange(null)} className={cn('rounded-lg p-2 text-primary-text/70 hover:bg-primary-text/10', focusRingClasses)}><X size={15} aria-hidden /></button>}
      </span>
      {problem ? <p role="alert" className="text-xs text-support-error">{problem}</p> : <p className="text-xs text-primary-text/70">{t('money.receiptHelp')}</p>}
    </div>
  )
}
