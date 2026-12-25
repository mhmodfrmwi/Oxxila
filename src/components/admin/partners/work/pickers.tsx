// Pickers for the campaign and PR batch forms: a product, a partner.
import { Loader2, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getPartnerDirectory } from '../../../../api/partnerAdmin'
import { searchStoreProducts } from '../../../../api/partnerWork.admin'
import { cn } from '../../../../lib/cn'
import type { ProductRef } from '../../../../types/partnerWorkAdmin'
import { adminInputClass } from '../../ui/adminInputStyles'
import { FromGroup } from '../groups/FromGroup'
import { useWork, type PickedPartner } from './helpers'

/** Search the store's products and pick one (shows the units in the store). */
export function ProductPicker({ onPick, exclude = [], disabled }: { onPick: (p: ProductRef) => void; exclude?: string[]; disabled?: boolean }) {
  const { t, pick } = useWork()
  const [q, setQ] = useState('')
  const [rows, setRows] = useState<ProductRef[]>([])
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    const c = new AbortController()
    const id = window.setTimeout(() => {
      setLoading(true)
      searchStoreProducts(q.trim(), { signal: c.signal })
        .then((r) => !c.signal.aborted && setRows(r.data ?? []))
        .catch(() => !c.signal.aborted && setRows([]))
        .finally(() => !c.signal.aborted && setLoading(false))
    }, 250)
    return () => {
      window.clearTimeout(id)
      c.abort()
    }
  }, [q])
  const list = rows.filter((r) => !exclude.includes(r._id)).slice(0, 8)
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" aria-hidden />
        <input
          className={cn(adminInputClass, 'ps-9')}
          value={q}
          disabled={disabled}
          placeholder={t('work.product.search')}
          aria-label={t('work.product.search')}
          onChange={(e) => setQ(e.target.value)}
        />
        {loading && <Loader2 size={14} className="absolute end-3 top-1/2 -translate-y-1/2 animate-spin text-primary-text/40" aria-hidden />}
      </div>
      {list.length > 0 ? (
        <ul className="max-h-48 overflow-y-auto rounded-xl border border-primary-text/10" role="listbox" aria-label={t('work.product.results')}>
          {list.map((p) => (
            <li key={p._id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-primary-text/[0.05] focus-visible:bg-primary-text/[0.05] focus-visible:outline-none"
                onClick={() => {
                  onPick(p)
                  setQ('')
                }}
              >
                <span className="min-w-0 truncate text-primary-text">{pick(p.nameAr, p.nameEn)}</span>
                <span className="shrink-0 text-xs text-primary-text/55">{t('work.product.prLeft', { n: p.prLeft ?? 0 })}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        !loading && <p className="text-xs text-primary-text/50">{t('work.product.none')}</p>
      )}
    </div>
  )
}

/** Search active partners and collect them (or just one when `single`). */
export function PartnerPicker({
  value,
  onChange,
  max,
  single,
  search,
}: {
  value: PickedPartner[]
  onChange: (v: PickedPartner[]) => void
  /** Other search (the content team has no `partners` permission). */
  search?: (q: string) => Promise<PickedPartner[]>
  max?: number
  single?: boolean
}) {
  const { t } = useWork()
  const [q, setQ] = useState('')
  const [found, setFound] = useState<PickedPartner[]>([])
  useEffect(() => {
    if (!q.trim()) {
      setFound([])
      return
    }
    const id = window.setTimeout(() => {
      const run = search
        ? search(q)
        : getPartnerDirectory({ status: 'active', q, sort: 'name', page: 1, limit: 6 }).then((r) => (r.data?.rows ?? []).map((x) => ({ _id: x._id, name: x.name, code: x.code })))
      run.then(setFound).catch(() => setFound([]))
    }, 300)
    return () => window.clearTimeout(id)
  }, [q, search])
  const full = !single && max !== undefined && value.length >= max
  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((p) => (
            <span key={p._id} className="inline-flex items-center gap-1 rounded-full bg-accent/10 py-1 ps-3 pe-1.5 text-sm text-accent">
              {p.name}
              <button type="button" aria-label={t('common.remove')} className="rounded-full p-0.5 hover:bg-accent/15" onClick={() => onChange(value.filter((x) => x._id !== p._id))}>
                <X size={13} aria-hidden />
              </button>
            </span>
          ))}
        </div>
      )}
      {!single && !search && max === undefined && <FromGroup onAdd={(people) => onChange([...value, ...people.filter((p) => !value.some((v) => v._id === p._id)).map(({ _id, name, code }) => ({ _id, name, code }))])} />}
      {!(single && value.length > 0) && (
        <>
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" aria-hidden />
            <input
              className={cn(adminInputClass, 'ps-9')}
              value={q}
              disabled={full}
              placeholder={t('work.partner.search')}
              aria-label={t('work.partner.search')}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {found.length > 0 && (
            <ul className="rounded-xl border border-primary-text/10">
              {found
                .filter((f) => !value.some((v) => v._id === f._id))
                .map((f) => (
                  <li key={f._id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm hover:bg-primary-text/[0.05] focus-visible:outline-none"
                      onClick={() => {
                        onChange(single ? [f] : [...value, f])
                        setQ('')
                        setFound([])
                      }}
                    >
                      <span className="text-primary-text">{f.name}</span>
                      <span className="text-xs text-primary-text/50" dir="ltr">{f.code}</span>
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </>
      )}
      {max !== undefined && !single && <p className="text-xs text-primary-text/50">{t('work.partner.count', { n: value.length, max })}</p>}
    </div>
  )
}
