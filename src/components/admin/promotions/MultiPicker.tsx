// src/components/admin/promotions/MultiPicker.tsx
//
// Searchable checklist for picking several products or categories (promotion scope, top-bar links).
import { Check, Loader2, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../../lib/cn'
import { focusRingClasses } from '../../ui/interactionStyles'

export interface PickerOption {
  id: string
  label: string
  hint?: string
  image?: string
}

export function MultiPicker({
  options,
  loading,
  value,
  onChange,
  single = false,
  placeholder,
}: {
  options: PickerOption[]
  loading?: boolean
  value: string[]
  onChange: (next: string[]) => void
  single?: boolean
  placeholder?: string
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = useMemo(
    () => (q ? options.filter((o) => o.label.toLowerCase().includes(q) || o.hint?.toLowerCase().includes(q)) : options),
    [options, q],
  )
  const selected = options.filter((o) => value.includes(o.id))

  function toggle(id: string) {
    if (single) onChange(value.includes(id) ? [] : [id])
    else onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id])
  }

  return (
    <div className="flex flex-col gap-2">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((o) => (
            <span key={o.id} className="inline-flex max-w-full items-center gap-1 rounded-full bg-accent/12 py-0.5 pe-1 ps-2.5 text-xs text-accent">
              <span className="truncate">{o.label}</span>
              <button
                type="button"
                onClick={() => toggle(o.id)}
                aria-label={t('admin.topBar.picker.remove', { name: o.label })}
                className={cn('rounded-full p-0.5 hover:bg-accent/20', focusRingClasses)}
              >
                <X size={12} aria-hidden />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-primary-text/10 bg-card">
        <label className="relative block border-b border-primary-text/10">
          <span className="sr-only">{placeholder ?? t('admin.topBar.picker.search')}</span>
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder ?? t('admin.topBar.picker.search')}
            className="w-full bg-transparent py-2.5 pe-3 ps-9 text-sm text-primary-text placeholder:text-primary-text/40 focus:outline-none"
          />
        </label>
        <ul className="max-h-56 overflow-y-auto p-1" role="listbox" aria-multiselectable={!single}>
          {loading ? (
            <li className="flex items-center justify-center gap-2 py-6 text-xs text-primary-text/50">
              <Loader2 size={14} className="animate-spin" aria-hidden />
              {t('admin.topBar.picker.loading')}
            </li>
          ) : shown.length === 0 ? (
            <li className="py-6 text-center text-xs text-primary-text/50">{t('admin.topBar.picker.empty')}</li>
          ) : (
            shown.slice(0, 80).map((o) => {
              const on = value.includes(o.id)
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => toggle(o.id)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-start text-sm transition-colors',
                      on ? 'bg-accent/10 text-primary-text' : 'text-primary-text/75 hover:bg-primary-text/[0.06]',
                      focusRingClasses,
                    )}
                  >
                    <span className={cn('grid size-4 shrink-0 place-items-center rounded border', on ? 'border-accent bg-accent text-white' : 'border-primary-text/25')}>
                      {on && <Check size={11} aria-hidden />}
                    </span>
                    {o.image ? <img src={o.image} alt="" className="size-7 shrink-0 rounded-md object-cover" /> : null}
                    <span className="min-w-0 flex-1 truncate">{o.label}</span>
                    {o.hint ? <span className="shrink-0 text-[11px] text-primary-text/45">{o.hint}</span> : null}
                  </button>
                </li>
              )
            })
          )}
        </ul>
      </div>
    </div>
  )
}
