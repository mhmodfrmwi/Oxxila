// src/hooks/useAdminUrlOpen.ts
import { useEffect, useLayoutEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Opens an admin drawer/detail when `?open=<id>` is present, then clears the param. `&section=` says which part to show.
 */
export function useAdminUrlOpen(
  onOpen: (id: string, section: string | null) => void,
  paramName = 'open',
) {
  const [searchParams, setSearchParams] = useSearchParams()
  const onOpenRef = useRef(onOpen)
  useLayoutEffect(() => {
    onOpenRef.current = onOpen
  })

  useEffect(() => {
    const id = searchParams.get(paramName)?.trim()
    if (!id) return

    onOpenRef.current(id, searchParams.get('section'))

    const next = new URLSearchParams(searchParams)
    next.delete(paramName)
    next.delete('section')
    setSearchParams(next, { replace: true })
  }, [paramName, searchParams, setSearchParams])
}
