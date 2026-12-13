// src/hooks/useTopBarLinks.ts
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getTopBarLinks, setTopBarLink } from '../api/topBar'
import { useToast } from '../context/ToastContext'
import type { TopBarLinkable } from '../types/topBar'
import { useAdminPermissions } from './useAdminPermissions'

/**
 * Which offers / coupons have a slide in the storefront top bar, plus the switch that adds or
 * removes one. Inert (empty, `canLink` false) for admins without the promotions permission.
 */
export function useTopBarLinks(source: TopBarLinkable) {
  const { t } = useTranslation()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canLink = can('promotions', 'update')
  const [linked, setLinked] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (!canLink) return
    const controller = new AbortController()
    getTopBarLinks(source, { signal: controller.signal })
      .then((r) => setLinked(new Set((r.data ?? []).map((x) => x.ref))))
      .catch(() => undefined)
    return () => controller.abort()
  }, [canLink, source])

  const setShown = useCallback(
    async (ref: string, show: boolean) => {
      try {
        await setTopBarLink(source, ref, show)
        setLinked((prev) => {
          const next = new Set(prev)
          if (show) next.add(ref)
          else next.delete(ref)
          return next
        })
      } catch {
        toast.error(t('admin.topBar.switch.failed'))
      }
    },
    [source, t, toast],
  )

  return { linked, canLink, setShown }
}
