// Hooks and plain helpers for the admin phase-5 pages (content, deliveries, uploads, library, settings).
import { useCallback, useEffect, useState } from 'react'
import { fetchBlobUrl } from '../../../../api/partnerContent.admin'
import { useToast } from '../../../../context/ToastContext'
import { refreshContentBadges } from '../../../../hooks/useAdminNavBadges'
import { ApiError } from '../../../../lib/api'
import type { ContentCard, ContentPlatform } from '../../../../types/partnerContentAdmin'
import { useDateFmt, useNumFmt, usePT } from '../hub/hooks'

/** Labels, formatting and API error text for the phase-5 pages. */
export function useCT() {
  const { t, i18n } = usePT()
  const ar = i18n.language === 'ar'
  const num = useNumFmt()
  const date = useDateFmt()
  const err = useCallback(
    (e: unknown): string => {
      if (!(e instanceof ApiError)) return t('content.err.generic')
      const key = e.code ? `content.err.${e.code}` : ''
      if (key && i18n.exists(`partnerAdmin:${key}`)) return t(key)
      // Server messages are English: in Arabic show the friendly generic text instead.
      return i18n.language === 'ar' ? t('content.err.generic') : e.message || t('content.err.generic')
    },
    [t, i18n],
  )
  return { t, ar, num, date, err, lang: i18n.language }
}

/** How an account is written: @name, or for Facebook (which gives a number only) the end of its number. */
export function useAccountName() {
  const { t } = useCT()
  return useCallback((platform: ContentPlatform, handle: string | null | undefined) => (!handle ? null : platform === 'facebook' ? t('content.fbAccount', { n: `\u2066${handle.slice(-4)}\u2069` }) : `\u2066@${handle.replace(/^@/, '')}\u2069`), [t])
}

/** Where the file of a post stands, in words: here, on its way, or why the partner has none. */
export function useFileSay() {
  const { t } = useCT()
  return (c: Pick<ContentCard, 'file' | 'storyFile' | 'format' | 'status'>): { tone: 'ok' | 'warn' | 'wait'; text: string } => {
    const { state, noFile, expectedAt } = c.file
    if (state === 'saved' || c.storyFile) return { tone: 'ok', text: t('content.fileSay.saved') }
    if (noFile) return { tone: 'warn', text: t('content.fileSay.noFile', { why: noFile.note || t(`content.fileSay.${noFile.reason}`) }) }
    if (expectedAt) return { tone: 'wait', text: t('content.fileSay.coming') }
    if (state === 'not_needed') return { tone: 'ok', text: t('content.fileSay.not_needed') }
    return state === 'task' ? { tone: 'warn', text: t('content.fileSay.task') } : { tone: 'wait', text: t('content.checks.noFile') }
  }
}

/** Runs an API call with a busy key, a success toast, readable errors; refreshes the menu badges. */
export function useAct(onDone?: () => void) {
  const { t, err } = useCT()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const run = useCallback(
    async (key: string, fn: () => Promise<unknown>, okText?: string): Promise<boolean> => {
      setBusy(key)
      try {
        await fn()
        if (okText) toast.success(okText)
        refreshContentBadges()
        onDone?.()
        return true
      } catch (e) {
        toast.error(t('common.failed'), err(e))
        return false
      } finally {
        setBusy(null)
      }
    },
    [err, onDone, t, toast],
  )
  return { busy, run }
}

/** Loads a protected file as an object URL (images are small; videos only when `enabled`). */
export function useAuthBlob(url: string | null | undefined, enabled = true) {
  const [state, setState] = useState<{ src: string | null; failed: boolean; key: string | null }>({ src: null, failed: false, key: null })
  useEffect(() => {
    if (!url || !enabled) return
    const c = new AbortController()
    let made: string | null = null
    fetchBlobUrl(url, c.signal)
      .then((u) => {
        made = u
        if (c.signal.aborted) URL.revokeObjectURL(u)
        else setState({ src: u, failed: false, key: url })
      })
      .catch(() => !c.signal.aborted && setState({ src: null, failed: true, key: url }))
    return () => {
      c.abort()
      if (made) URL.revokeObjectURL(made)
    }
  }, [url, enabled])
  const mine = state.key === url
  return { src: mine ? state.src : null, failed: mine && state.failed, loading: Boolean(url && enabled) && !(mine && (state.src || state.failed)) }
}

export function sizeText(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export const isVideo = (mime?: string | null) => Boolean(mime?.startsWith('video/'))

/** ISO → hours left text like "5" for stories. */
export function hoursLeftOf(iso: string | null | undefined): number | null {
  if (!iso) return null
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 3600000))
}
