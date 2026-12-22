// src/components/loyalty/InviteCapture.tsx
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState, type CSSProperties } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { countInviteVisit, getInvite } from '../../api/loyalty'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { asShareSource, dismissInviteBanner, isInviteBannerDismissed, isNewVisit, readInviteRef, saveInviteRef, saveInviteSource } from '../../lib/invite'
import type { InviteInfo } from '../../types/loyalty'
import { InviteBannerCard } from './InviteBannerCard'

const CODE_PATTERN = /^[A-Z0-9_-]{3,20}$/
/** How long the card stays before hiding itself (paused while hovered / focused). */
const VISIBLE_MS = 8000

/**
 * Handles invite links (`/?ref=CODE` on any page): remembers the code for signup attribution,
 * keeps it as the pending coupon (applied once the bag has items), strips `ref` and `via` from the URL,
 * and shows a "X gave you N% off" card.
 */
export function InviteCapture() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { rememberCoupon } = useCart()
  const [invite, setInvite] = useState<InviteInfo | null>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const raw = params.get('ref')
    if (!raw) return
    const code = raw.trim().toUpperCase()
    const via = asShareSource(params.get('via'))
    params.delete('ref')
    params.delete('via')
    const search = params.toString()
    navigate({ pathname: location.pathname, search: search ? `?${search}` : '', hash: location.hash }, { replace: true })
    if (!CODE_PATTERN.test(code)) return

    saveInviteRef(code)
    saveInviteSource(code, via)
    if (isNewVisit(code, via)) void countInviteVisit(code, via).catch(() => {})
    rememberCoupon(code)
    getInvite(code)
      .then((response) => {
        if (response.data && !isInviteBannerDismissed(code)) setInvite(response.data)
      })
      .catch(() => {
        /* unknown code — nothing to show */
      })
  }, [location.hash, location.pathname, location.search, navigate, rememberCoupon])

  // Coming back later in the same session (no ?ref): show the banner again until dismissed.
  useEffect(() => {
    const code = readInviteRef()
    if (!code || invite || isInviteBannerDismissed(code)) return
    getInvite(code)
      .then((response) => {
        if (response.data) setInvite(response.data)
      })
      .catch(() => {})
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function close() {
    if (invite) dismissInviteBanner(invite.code)
    setInvite(null)
  }

  return (
    <AnimatePresence>
      {invite ? (
        <motion.aside
          role="status"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          className="fixed inset-x-3 bottom-3 z-[75] mx-auto max-w-md sm:inset-x-auto sm:end-5 sm:bottom-5"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={() => setPaused(false)}
        >
          <div className="relative">
            <InviteBannerCard invite={invite} showCta={!isAuthenticated} onClose={close} />
            {/* Empties over VISIBLE_MS; when it ends the card closes (the code stays saved). */}
            <span
              aria-hidden
              className="invite-timer pointer-events-none absolute inset-x-6 bottom-1.5 h-0.5 rounded-full bg-accent/70"
              data-paused={paused ? 'true' : 'false'}
              style={{ '--invite-timer-ms': `${VISIBLE_MS}ms` } as CSSProperties}
              onAnimationEnd={close}
            />
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  )
}
