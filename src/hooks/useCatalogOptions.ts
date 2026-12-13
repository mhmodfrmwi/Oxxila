// src/hooks/useCatalogOptions.ts
import { useEffect, useState } from 'react'
import type { PickerOption } from '../components/admin/promotions/MultiPicker'

/** Loads products and categories once for pickers (admin lists, first 200 / 100). */
export function useCatalogOptions(enabled: boolean, isAr: boolean) {
  const [products, setProducts] = useState<PickerOption[]>([])
  const [categories, setCategories] = useState<PickerOption[]>([])
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    setLoading(true)
    void Promise.all([
      import('../api/admin/products').then((m) => m.getAdminProducts({ page: 1, limit: 200, sort: 'name' }, { signal: controller.signal })),
      import('../api/admin/categories').then((m) => m.getAdminCategories({ limit: 100 }, { signal: controller.signal })),
    ])
      .then(([p, c]) => {
        setProducts(
          (p.data ?? []).map((x) => ({
            id: x._id,
            label: (isAr ? x.nameAr : x.nameEn) || x.name,
            hint: isAr ? x.category?.nameAr || x.category?.name : x.category?.nameEn || x.category?.name,
            image: x.images?.[0],
          })),
        )
        setCategories((c.data ?? []).map((x) => ({ id: x._id, label: (isAr ? x.nameAr : x.nameEn) || x.name })))
      })
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [enabled, isAr])
  return { products, categories, loading }
}
