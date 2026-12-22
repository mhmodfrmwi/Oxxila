// The pieces every knowledge editing tab uses.
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, Pencil, Search, Trash2, Users } from 'lucide-react'
import type { ReactNode, Ref } from 'react'
import { cn } from '../../../../lib/cn'
import type { KnowledgeVisibility } from '../../../../types/partnerKnowledge'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminChoiceCards } from '../../ui/AdminChoiceCards'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { AdminTabs } from '../../ui/AdminTabs'
import { Select } from '../../ui/Select'
import { usePT } from '../hub/hooks'
import { ConfirmDialog } from '../work/shared'
import { BRAND, VISIBILITIES } from './helpers'

const ICONS = { partners: Eye, team: Users, hidden: EyeOff }
const TONE: Record<KnowledgeVisibility, string> = {
  partners: 'bg-support-success/10 text-support-success ring-support-success/20',
  team: 'bg-support-warning/12 text-support-warning ring-support-warning/25',
  hidden: 'bg-primary-text/[0.06] text-secondary-text ring-primary-text/15',
}

/** The coloured «who sees it» menu on a row. */
export function VisibilityMenu({ value, onChange, name, disabled }: { value: KnowledgeVisibility; onChange: (v: KnowledgeVisibility) => void; name: string; disabled?: boolean }) {
  const { t } = usePT()
  const Icon = ICONS[value]
  return (
    <span className={cn('relative inline-flex h-8 shrink-0 items-center rounded-full ring-1 ring-inset', TONE[value], disabled && 'opacity-70')}>
      <Icon size={14} aria-hidden className="pointer-events-none absolute start-3" />
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as KnowledgeVisibility)}
        aria-label={t('kn.whoSees', { name })}
        className={cn('h-full cursor-pointer appearance-none rounded-full bg-transparent ps-8 pe-7 text-xs font-semibold text-inherit disabled:cursor-default', focusRingClasses)}
      >
        {VISIBILITIES.map((v) => <option key={v} value={v} className="bg-background text-primary-text">{t(`kn.visibility.${v}`)}</option>)}
      </select>
      <ChevronDown size={13} aria-hidden className="pointer-events-none absolute end-2.5" />
    </span>
  )
}

/** The same choice in a form, with what each one means. */
export function VisibilityChoice({ value, onChange }: { value: KnowledgeVisibility; onChange: (v: KnowledgeVisibility) => void }) {
  const { t } = usePT()
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm font-medium text-primary-text">{t('kn.visibilityLabel')}</p>
      <AdminChoiceCards
        aria-label={t('kn.visibilityLabel')}
        value={value}
        onChange={onChange}
        className="sm:grid-cols-3"
        options={VISIBILITIES.map((v) => ({ value: v, icon: ICONS[v], title: t(`kn.visibility.${v}`), description: t(`kn.visibilityHelp.${v}`) }))}
      />
    </div>
  )
}

/** All / partners / team / hidden, each with its count. */
export function VisibilityTabs({ rows, value, onChange }: { rows: { visibility: KnowledgeVisibility }[]; value: KnowledgeVisibility | 'all'; onChange: (v: KnowledgeVisibility | 'all') => void }) {
  const { t } = usePT()
  return (
    <AdminTabs
      aria-label={t('kn.visibilityLabel')}
      value={value}
      onChange={onChange}
      items={(['all', ...VISIBILITIES] as const).map((v) => ({
        value: v,
        label: v === 'all' ? t('common.all') : t(`kn.visibility.${v}`),
        count: v === 'all' ? rows.length : rows.filter((r) => r.visibility === v).length,
      }))}
    />
  )
}

export function SearchBox({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="relative min-w-0 flex-1 sm:min-w-60">
      <Search size={16} aria-hidden className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-secondary-text" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} className={cn(adminInputClass, 'h-[43.2px] rounded-2xl ps-10')} />
    </div>
  )
}

/** Choosing one product, or the brand itself. */
export function ProductSelect({ value, onChange, names, id, describedBy }: { value: string | null; onChange: (v: string | null) => void; names: Map<string, string>; id?: string; describedBy?: string }) {
  const { t } = usePT()
  const gone = value && !names.has(value)
  return (
    <Select
      id={id}
      aria-describedby={describedBy}
      value={value ?? BRAND}
      onValueChange={(v) => onChange(v === BRAND ? null : v)}
      options={[
        { value: BRAND, label: t('kn.brandOption') },
        ...[...names].map(([v, label]) => ({ value: v, label })),
        ...(gone ? [{ value, label: t('kn.offSale') }] : []),
      ]}
    />
  )
}

interface PairProps {
  label: string
  ar: string
  en: string
  onAr: (v: string) => void
  onEn: (v: string) => void
  max: number
  /** Shows a text box of this many lines instead of one line. */
  rows?: number
  required?: boolean
  error?: string | null
  help?: ReactNode
  arRef?: Ref<HTMLTextAreaElement>
}

/** The same text in Arabic and in English. */
export function PairField({ label, ar, en, onAr, onEn, max, rows, required, error, help, arRef }: PairProps) {
  const { t } = usePT()
  const box = cn(adminInputClass, 'h-auto min-h-0 resize-y py-2.5 leading-6')
  const side = (lang: 'ar' | 'en', value: string, set: (v: string) => void) => (
    <AdminField
      key={lang}
      label={<>{label} <span className="font-normal text-secondary-text">{t(`kn.lang.${lang}`)}</span></>}
      error={lang === 'ar' ? error : null}
      help={lang === 'ar' ? help : undefined}
    >
      {({ id, describedBy }) => {
        const shared = {
          id, value, maxLength: max, dir: lang === 'ar' ? 'rtl' : 'ltr', lang,
          'aria-describedby': describedBy, 'aria-required': (required && lang === 'ar') || undefined, 'aria-invalid': (lang === 'ar' && Boolean(error)) || undefined,
        } as const
        return rows
          ? <textarea {...shared} ref={lang === 'ar' ? arRef : undefined} rows={rows} onChange={(e) => set(e.target.value)} className={box} />
          : <input {...shared} type="text" onChange={(e) => set(e.target.value)} className={adminInputClass} />
      }}
    </AdminField>
  )
  return <div className="grid gap-3 sm:grid-cols-2">{side('ar', ar, onAr)}{side('en', en, onEn)}</div>
}

/** Other words people search with; typed with commas between them. */
export function KeywordsField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = usePT()
  return (
    <AdminField label={t('kn.keywords')} help={t('kn.keywordsHelp')}>
      {({ id, describedBy }) => <input id={id} type="text" value={value} maxLength={1500} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} placeholder={t('kn.keywordsExample')} className={adminInputClass} />}
    </AdminField>
  )
}

const iconButton = cn(
  'flex size-8 shrink-0 items-center justify-center rounded-lg text-secondary-text transition-colors hover:bg-primary-text/[0.07] hover:text-primary-text disabled:pointer-events-none disabled:opacity-30',
  focusRingClasses,
)

export function IconButton({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className={cn(iconButton, danger && 'hover:bg-support-error/10 hover:text-support-error')}>{children}</button>
}

/** Up and down; the order here is the order partners see. */
export function MoveButtons({ index, count, onMove, name, className }: { index: number; count: number; onMove: (step: 1 | -1) => void; name: string; className?: string }) {
  const { t } = usePT()
  return (
    <span className={cn('flex shrink-0', className)}>
      <IconButton label={t('kn.moveUp', { name })} disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={15} aria-hidden /></IconButton>
      <IconButton label={t('kn.moveDown', { name })} disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={15} aria-hidden /></IconButton>
    </span>
  )
}

export function EditDelete({ name, onEdit, onDelete }: { name: string; onEdit?: () => void; onDelete?: () => void }) {
  const { t } = usePT()
  return (
    <span className="flex shrink-0">
      {onEdit ? <IconButton label={t('kn.edit', { name })} onClick={onEdit}><Pencil size={15} aria-hidden /></IconButton> : null}
      {onDelete ? <IconButton label={t('kn.delete', { name })} danger onClick={onDelete}><Trash2 size={15} aria-hidden /></IconButton> : null}
    </span>
  )
}

export function DeleteDialog({ name, busy, onClose, onConfirm }: { name: string | null; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  const { t } = usePT()
  return (
    <ConfirmDialog
      open={name !== null}
      danger
      busy={busy}
      title={t('kn.deleteTitle')}
      lines={[...(name ? [`«${name}»`] : []), t('kn.deleteText')]}
      confirmLabel={t('kn.deleteYes')}
      cancelLabel={t('common.cancel')}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  )
}

/** Asks before a half-written form is closed. */
export function LeaveDialog({ open, onStay, onLeave }: { open: boolean; onStay: () => void; onLeave: () => void }) {
  const { t } = usePT()
  return (
    <ConfirmDialog open={open} danger title={t('work.form.leaveTitle')} lines={[t('work.form.leaveText')]} confirmLabel={t('work.form.leaveYes')} cancelLabel={t('work.form.leaveNo')} onClose={onStay} onConfirm={onLeave} />
  )
}
