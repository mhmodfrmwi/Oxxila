import { useCallback, useEffect, useRef, useState } from 'react'
import { getPartnerNotices } from '../api/partnerHub'
import { readPartnerNoticeIds } from '../api/partnerDash'
import { usePartner } from '../components/partners/partnerContext'
import type { PartnerNotice } from '../types/partnerHub'

/** The partner's notifications. Nothing is marked read by looking: a line is read when it is opened, or with "mark all read". */
export function usePartnerNotices() {
  const { shell, update } = usePartner()
  const [notices, setNotices] = useState<PartnerNotice[] | null>(null)
  const [failed, setFailed] = useState(false)

  // Read again when something new arrives while the list is open, not when a line is marked read here.
  const seen = useRef(shell.unread)
  const [fresh, setFresh] = useState(0)
  useEffect(() => {
    if (shell.unread > seen.current) setFresh((n) => n + 1)
    seen.current = shell.unread
  }, [shell.unread])

  useEffect(() => {
    let active = true
    getPartnerNotices()
      .then((response) => active && setNotices(response.data ?? []))
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [fresh])

  const markOne = useCallback(
    (id: string) => {
      const was = notices?.find((n) => n._id === id)
      if (!was || was.read) return
      setNotices((list) => list?.map((n) => (n._id === id ? { ...n, read: true } : n)) ?? null)
      update({ unread: Math.max(0, shell.unread - 1) })
      void readPartnerNoticeIds([id]).catch(() => {})
    },
    [notices, shell.unread, update],
  )

  const markAll = useCallback(async () => {
    await readPartnerNoticeIds()
    setNotices((list) => list?.map((n) => ({ ...n, read: true })) ?? null)
    update({ unread: 0 })
  }, [update])

  return { notices, failed, markOne, markAll }
}
