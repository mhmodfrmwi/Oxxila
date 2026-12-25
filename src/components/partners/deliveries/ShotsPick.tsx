// The screenshots of the numbers: up to four, each with its picture.
import { ImagePlus, Plus, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { checkFile } from './helpers'

export const MAX_SHOTS = 4

export function ShotsPick({ label, hint, files, onPick, error, optional }: { label: string; hint?: string; files: File[]; onPick: (files: File[]) => void; error?: string; optional?: boolean }) {
  const { t } = useTranslation('hub')
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [problem, setProblem] = useState('')
  const [over, setOver] = useState(false)
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files])
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews])

  function take(list: FileList | null) {
    const next = [...(list ?? [])]
    if (!next.length) return
    const bad = next.map((file) => checkFile(file, 'screenshot')).find(Boolean)
    setProblem(bad ? t(`deliv.err.${bad}`) : '')
    const good = next.filter((file) => !checkFile(file, 'screenshot') && !files.some((x) => x.name === file.name && x.size === file.size))
    if (good.length) onPick([...files, ...good].slice(0, MAX_SHOTS))
  }
  const drag = {
    onDragOver: (event: DragEvent) => { event.preventDefault(); setOver(true) },
    onDragLeave: () => setOver(false),
    onDrop: (event: DragEvent) => { event.preventDefault(); setOver(false); take(event.dataTransfer.files) },
  }
  const shown = problem || error
  return (
    <div className="pp-f">
      <label htmlFor={id}>{label}{optional ? <span className="pp-m ms-1 font-normal">{t('deliv.optional')}</span> : null}</label>
      {hint ? <span className="pp-m pp-s font-normal">{hint}</span> : null}
      <input ref={input} id={id} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { take(e.target.files); e.target.value = '' }} />
      {files.length ? (
        <div className="grid grid-cols-4 gap-2" {...drag}>
          {files.map((file, i) => (
            <span key={`${file.name}${file.size}`} className="relative aspect-[3/4] overflow-hidden rounded-[var(--pp-r2,14px)] border border-[var(--pp-line)] bg-[var(--pp-tint)]">
              <img src={previews[i]} alt={file.name} className="size-full object-cover" />
              <button type="button" className="absolute end-1 top-1 flex size-7 items-center justify-center rounded-full bg-black/60 text-white" aria-label={`${t('deliv.remove')} ${file.name}`} onClick={() => onPick(files.filter((x) => x !== file))}><X size={14} aria-hidden /></button>
            </span>
          ))}
          {files.length < MAX_SHOTS ? (
            <button type="button" onClick={() => input.current?.click()} className={cn('flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-[var(--pp-r2,14px)] border-2 border-dashed border-[var(--pp-dash)] bg-[var(--pp-tint)] text-[12px] font-semibold', over && 'bg-[var(--pp-soft)]')}>
              <Plus size={20} aria-hidden className="text-[var(--pp-link)]" />
              {t('deliv.add.statsMore')}
              <bdi className="pp-m font-normal">{t('deliv.add.statsCount', { n: files.length, max: MAX_SHOTS })}</bdi>
            </button>
          ) : null}
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} {...drag} className={cn('flex w-full flex-col items-center gap-1 rounded-[var(--pp-r3,20px)] border-2 border-dashed border-[var(--pp-dash)] bg-[var(--pp-tint)] px-4 py-6 text-center', over && 'bg-[var(--pp-soft)]')}>
          <ImagePlus size={24} strokeWidth={1.6} aria-hidden className="text-[var(--pp-link)]" />
          <b className="font-semibold">{t('deliv.drop')}</b>
          <span className="pp-m pp-s font-normal">{t('deliv.dropOr')}</span>
        </button>
      )}
      {shown ? <span role="alert" className="pp-err">{shown}</span> : null}
    </div>
  )
}
