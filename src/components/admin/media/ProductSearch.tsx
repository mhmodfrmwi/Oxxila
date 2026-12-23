import { Loader2, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getAdminProducts } from '../../../api/admin/products'
import { cn } from '../../../lib/cn'
import type { ApiProduct } from '../../../types/catalog'
import { catalogDisplayName } from '../../../utils/catalogDisplayName'
import { resolveProductImageUrl } from '../../../utils/productImage'
import { adminInputClass } from '../ui/adminInputStyles'

interface ProductSearchProps {
  onPick: (product: ApiProduct) => void
  /** Products left out of the list. */
  exclude?: readonly string[]
  filter?: (product: ApiProduct) => boolean
  disabled?: boolean
}

/** Find a product of the store and pick it. */
export function ProductSearch({ onPick, exclude = [], filter, disabled }: ProductSearchProps) {
  const { t, i18n } = useTranslation()
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<ApiProduct[] | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      getAdminProducts({ keyword: query.trim() || undefined, limit: 20 }, { signal: controller.signal })
        .then((response) => setRows(response.data ?? []))
        .catch(() => !controller.signal.aborted && setRows([]))
    }, query ? 250 : 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const list = (rows ?? []).filter((row) => !exclude.includes(row._id) && (!filter || filter(row)))
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search size={15} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" />
        <input className={cn(adminInputClass, 'ps-9')} value={query} disabled={disabled} onChange={(event) => setQuery(event.target.value)} placeholder={t('admin.media.product.search')} aria-label={t('admin.media.product.search')} />
      </div>
      <ul className="max-h-60 overflow-y-auto rounded-xl border border-primary-text/10" aria-label={t('admin.media.product.results')}>
        {rows === null ? (
          <li className="flex justify-center p-4 text-secondary-text"><Loader2 size={16} className="animate-spin" aria-hidden /></li>
        ) : list.length === 0 ? (
          <li className="p-4 text-center text-sm text-secondary-text">{t('admin.media.product.none')}</li>
        ) : (
          list.map((product) => (
            <li key={product._id}>
              <button type="button" disabled={disabled} onClick={() => onPick(product)} className="flex w-full items-center gap-3 px-3 py-2 text-start text-sm hover:bg-primary-text/[0.05] focus-visible:bg-primary-text/[0.05] focus-visible:outline-none">
                <img src={resolveProductImageUrl(product.images?.[0])} alt="" className="size-9 shrink-0 rounded-lg bg-white object-contain" />
                <span className="min-w-0 truncate text-primary-text">{catalogDisplayName(product, i18n.language, 'product')}</span>
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}
