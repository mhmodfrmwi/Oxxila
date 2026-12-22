// A list of short lines, each in Arabic and English, that can be added, moved and removed.
import { Plus } from 'lucide-react'
import { useRef } from 'react'
import { cn } from '../../../../lib/cn'
import { AdminButton } from '../../ui/AdminButton'
import { adminInputClass } from '../../ui/adminInputStyles'
import { usePT } from '../hub/hooks'
import { SectionCard } from '../hub/kit'
import { keyed, moved, type Line } from './helpers'
import { EditDelete, MoveButtons } from './parts'

export function LineList({ title, help, rows, max, onChange }: { title: string; help?: string; rows: Line[]; max: number; onChange: (rows: Line[]) => void }) {
  const { t } = usePT()
  const wrap = useRef<HTMLDivElement>(null)
  const add = () => {
    onChange([...rows, keyed({ ar: '', en: '' })])
    window.requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>('li:last-child input')?.focus())
  }
  const set = (i: number, patch: Partial<Line>) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)))
  return (
    <SectionCard title={title} subtitle={help}>
      <div ref={wrap} className="flex flex-col gap-3">
        {rows.length ? (
          <ol className="flex flex-col gap-3">
            {rows.map((row, i) => {
              const label = `${title} ${i + 1}`
              return (
                <li key={row.key} className="flex flex-wrap items-center gap-2 max-lg:rounded-xl max-lg:bg-primary-text/[0.03] max-lg:p-2.5 lg:flex-nowrap">
                  <span aria-hidden className="w-5 shrink-0 text-center text-sm font-semibold text-secondary-text tabular-nums">{i + 1}</span>
                  {(['ar', 'en'] as const).map((l) => (
                    <input key={l} type="text" value={row[l]} maxLength={400} dir={l === 'ar' ? 'rtl' : 'ltr'} lang={l} onChange={(e) => set(i, { [l]: e.target.value })} placeholder={t(`kn.lang.${l}`)} aria-label={`${label} · ${t(`kn.lang.${l}`)}`} className={cn(adminInputClass, 'min-w-0 max-lg:order-1 max-lg:basis-full lg:flex-1')} />
                  ))}
                  <span className="ms-auto flex">
                    <MoveButtons index={i} count={rows.length} name={label} onMove={(step) => onChange(moved(rows, i, step))} />
                    <EditDelete name={label} onDelete={() => onChange(rows.filter((_, n) => n !== i))} />
                  </span>
                </li>
              )
            })}
          </ol>
        ) : null}
        {rows.length < max ? <AdminButton size="sm" variant="secondary" className="self-start" onClick={add}><Plus size={14} aria-hidden />{t('kn.addLine')}</AdminButton> : null}
      </div>
    </SectionCard>
  )
}
