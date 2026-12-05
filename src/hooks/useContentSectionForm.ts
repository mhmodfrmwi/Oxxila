// src/hooks/useContentSectionForm.ts
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const defaultSnapshot = (value: unknown) => JSON.stringify(value)

interface ContentSectionFormOptions<T> {
  /** Initial values shown before the first load finishes. */
  initial: T
  load: () => Promise<T>
  /** Persist the values (last-saved copy given to skip unchanged parts); resolves with the saved values (as the server returns them). */
  save: (values: T, saved: T) => Promise<T>
  /** Turn values into a comparable snapshot (defaults to JSON). */
  snapshot?: (values: T) => string
}

/**
 * Form state for one Website Content section: values, last-saved copy,
 * unsaved-changes flag, discard and save.
 */
export function useContentSectionForm<T>({ initial, load, save, snapshot }: ContentSectionFormOptions<T>) {
  const [values, setValues] = useState<T>(initial)
  const [saved, setSaved] = useState<T>(initial)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  // Callers pass inline functions; keep the latest without re-running effects.
  const loadRef = useRef(load)
  const saveRef = useRef(save)
  useEffect(() => {
    loadRef.current = load
    saveRef.current = save
  })
  // Pass a module-level function (it's used during render).
  const toSnapshot = snapshot ?? defaultSnapshot

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const next = await loadRef.current()
      setValues(next)
      setSaved(next)
      setLoaded(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load these settings.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const update = useCallback((patch: Partial<T> | ((previous: T) => T)) => {
    setValues((previous) =>
      typeof patch === 'function' ? patch(previous) : { ...previous, ...patch },
    )
  }, [])

  const dirty = useMemo(
    () => loaded && toSnapshot(values) !== toSnapshot(saved),
    [loaded, values, saved, toSnapshot],
  )

  const discard = useCallback(() => {
    setValues(saved)
    setError(null)
  }, [saved])

  const submit = useCallback(async () => {
    setSaving(true)
    setError(null)
    try {
      const next = await saveRef.current(values, saved)
      setValues(next)
      setSaved(next)
      return next
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save these settings.')
      throw err
    } finally {
      setSaving(false)
    }
  }, [values, saved])

  return { values, saved, update, loading, loaded, saving, error, dirty, discard, save: submit, reload }
}
