// src/components/admin/website-content/ContentFields.tsx
import { ArrowDown, ArrowUp, FileText, Trash2, UploadCloud } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'
import { AdminField } from '../ui/AdminField'
import { adminInputClass } from '../ui/adminInputStyles'

interface IconInputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon: ReactNode
}

/** Text input with an icon at its start. */
export function IconInput({ icon, className, ...props }: IconInputProps) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-secondary-text" aria-hidden>
        {icon}
      </span>
      <input className={cn(adminInputClass, 'ps-9', className)} {...props} />
    </div>
  )
}

interface BilingualFieldsProps {
  label: string
  en: string
  ar: string
  onEnChange: (value: string) => void
  onArChange: (value: string) => void
  multiline?: boolean
  enPlaceholder?: string
  arPlaceholder?: string
  help?: string
  /** Both languages must be filled (the store has no built-in text to fall back on). */
  required?: boolean
  maxLength?: number
}

/** English and Arabic versions of one text, side by side (Arabic typed right-to-left). */
export function BilingualFields({
  label,
  en,
  ar,
  onEnChange,
  onArChange,
  multiline = false,
  enPlaceholder,
  arPlaceholder,
  help,
  required = false,
  maxLength,
}: BilingualFieldsProps) {
  const { t } = useTranslation()
  const control = (value: string, onChange: (value: string) => void, lang: 'en' | 'ar', placeholder?: string) => {
    const missing = required && !value.trim()
    const shared = {
      value,
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      placeholder,
      maxLength,
      required,
      'aria-invalid': missing || undefined,
    } as const
    const invalidClass = missing ? 'border-support-error/50' : undefined
    return ({ id, describedBy }: { id: string; describedBy: string | undefined }) =>
      multiline ? (
        <textarea
          id={id}
          aria-describedby={describedBy}
          rows={3}
          onChange={(event) => onChange(event.target.value)}
          className={cn(adminInputClass, 'h-auto min-h-[5.5rem] resize-y py-2.5 leading-6', invalidClass)}
          {...shared}
        />
      ) : (
        <input
          id={id}
          aria-describedby={describedBy}
          type="text"
          onChange={(event) => onChange(event.target.value)}
          className={cn(adminInputClass, invalidClass)}
          {...shared}
        />
      )
  }

  const requiredTag = (value: string) => {
    if (!required) return null
    const missing = !value.trim()
    return (
      <span className={cn('text-[0.6875rem]', missing ? 'font-medium text-support-error' : 'text-secondary-text')}>
        {t(missing ? 'admin.websiteContent.fields.missing' : 'admin.websiteContent.fields.required')}
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label={`${label} · ${t('admin.websiteContent.fields.english')}`} aside={requiredTag(en)}>
          {control(en, onEnChange, 'en', enPlaceholder)}
        </AdminField>
        <AdminField label={`${label} · ${t('admin.websiteContent.fields.arabic')}`} aside={requiredTag(ar)}>
          {control(ar, onArChange, 'ar', arPlaceholder)}
        </AdminField>
      </div>
      {help ? <p className="text-xs leading-5 text-secondary-text">{help}</p> : null}
    </div>
  )
}

interface FileDropZoneProps {
  /** Image to show (blob URL for an unsaved file, or the saved URL). */
  previewUrl?: string | null
  /** Name of a non-image file (e.g. a PDF) to show instead of a thumbnail. */
  fileName?: string | null
  accept: string
  onFile: (file: File) => void
  title: string
  hint?: string
  /** Shown on the chip once a file is there. */
  replaceLabel: string
  disabled?: boolean
  className?: string
  /** Aspect ratio class for the preview box (e.g. "aspect-video"). */
  aspectClassName?: string
}

/** Click or drop a file; shows the current image (or file name) with a "replace" chip. */
export function FileDropZone({
  previewUrl,
  fileName,
  accept,
  onFile,
  title,
  hint,
  replaceLabel,
  disabled = false,
  className,
  aspectClassName = 'aspect-video',
}: FileDropZoneProps) {
  const id = useId()
  const [dragging, setDragging] = useState(false)
  const hasContent = Boolean(previewUrl || fileName)

  function pick(files: FileList | null) {
    const file = files?.[0]
    if (file) onFile(file)
  }

  return (
    <label
      htmlFor={id}
      onDragOver={(event) => {
        if (disabled) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        if (!disabled) pick(event.dataTransfer.files)
      }}
      className={cn(
        'group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed text-center transition-colors',
        aspectClassName,
        dragging ? 'border-accent bg-accent/10' : 'border-primary-text/20 bg-primary-text/[0.03] hover:border-accent/60',
        'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40',
        disabled && 'pointer-events-none opacity-60',
        className,
      )}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          pick(event.target.files)
          event.target.value = ''
        }}
      />
      {previewUrl ? (
        <img src={previewUrl} alt="" className="absolute inset-0 size-full object-cover" />
      ) : fileName ? (
        <span className="flex flex-col items-center gap-2 px-4 text-primary-text">
          <FileText size={28} aria-hidden className="text-accent" />
          <span className="max-w-full truncate text-sm font-medium" dir="ltr">
            {fileName}
          </span>
        </span>
      ) : (
        <span className="flex flex-col items-center gap-2 px-4">
          <span className="flex size-10 items-center justify-center rounded-full bg-accent/12 text-accent">
            <UploadCloud size={18} aria-hidden />
          </span>
          <span className="text-sm font-medium text-primary-text">{title}</span>
          {hint ? <span className="text-xs text-secondary-text">{hint}</span> : null}
        </span>
      )}
      {hasContent ? (
        <span className="absolute end-2 bottom-2 inline-flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[0.6875rem] font-medium text-white opacity-90 group-hover:opacity-100">
          <UploadCloud size={12} aria-hidden />
          {replaceLabel}
        </span>
      ) : null}
    </label>
  )
}

interface ShowOnStoreCheckboxProps {
  checked: boolean
  onChange: (checked: boolean) => void
  /** What is being shown / hidden, for screen readers (e.g. "Phone"). */
  itemLabel: string
  disabled?: boolean
}

/** Small "Shown" checkbox for one item (a contact line, an icon, a message …). */
export function ShowOnStoreCheckbox({ checked, onChange, itemLabel, disabled }: ShowOnStoreCheckboxProps) {
  const { t } = useTranslation()
  return (
    <label
      className={cn(
        'inline-flex shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.6875rem] font-medium transition-colors',
        checked ? 'bg-support-success/12 text-support-success' : 'bg-primary-text/10 text-secondary-text',
        'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40',
        disabled && 'pointer-events-none opacity-60',
      )}
    >
      <input
        type="checkbox"
        className="size-3.5 accent-[var(--accent)]"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        aria-label={t('admin.websiteContent.item.showAria', { item: itemLabel })}
      />
      {checked ? t('admin.websiteContent.item.shown') : t('admin.websiteContent.item.hidden')}
    </label>
  )
}

interface ListItemActionsProps {
  index: number
  count: number
  onMove: (from: number, to: number) => void
  onRemove: () => void
  removeLabel: string
  /** Fewest items the list may keep (remove is disabled at this count). */
  minCount?: number
  disabled?: boolean
}

const iconButtonClass = cn(
  'flex size-8 items-center justify-center rounded-lg text-secondary-text transition-colors hover:bg-primary-text/[0.06] hover:text-primary-text disabled:pointer-events-none disabled:opacity-35',
  focusRingClasses,
)

/** Move up / move down / remove buttons for one item of an editable list. */
export function ListItemActions({
  index,
  count,
  onMove,
  onRemove,
  removeLabel,
  minCount = 1,
  disabled = false,
}: ListItemActionsProps) {
  const { t } = useTranslation()
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        className={iconButtonClass}
        onClick={() => onMove(index, index - 1)}
        disabled={disabled || index === 0}
        aria-label={t('admin.websiteContent.moveUp')}
      >
        <ArrowUp size={15} aria-hidden />
      </button>
      <button
        type="button"
        className={iconButtonClass}
        onClick={() => onMove(index, index + 1)}
        disabled={disabled || index === count - 1}
        aria-label={t('admin.websiteContent.moveDown')}
      >
        <ArrowDown size={15} aria-hidden />
      </button>
      <button
        type="button"
        className={cn(iconButtonClass, 'hover:bg-support-error/10 hover:text-support-error')}
        onClick={onRemove}
        disabled={disabled || count <= minCount}
        aria-label={removeLabel}
      >
        <Trash2 size={15} aria-hidden />
      </button>
    </span>
  )
}
