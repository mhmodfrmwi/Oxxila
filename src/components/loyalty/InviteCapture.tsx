// src/components/loyalty/InviteCapture.tsx
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getInvite } from '../../api/loyalty'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { dismissInviteBanner, isInviteBannerDismissed, readInviteRef, saveInviteRef } from '../../lib/invite'
import type { InviteInfo } from '../../types/loyalty'
import { InviteBannerCard } from './InviteBannerCard'

const CODE_PATTERN = /^[A-Z0-9_-]{3,20}$/

/**
 * Handles invite links (`/?ref=CODE` on any page): remembers the code for signup attribution,
 * keeps it as the pending coupon (applied once the bag has items), strips `ref` from the URL,
 * and shows a "X gave you N% off" card.
 */
export function InviteCapture() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { rememberCoupon } = useCart()
  const [invite, setInvite] = useState<InviteInfo | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const raw = params.get('ref')
    if (!raw) return
    const code = raw.trim().toUpperCase()
    params.delete('ref')
    const search = params.toString()
    navigate({ pathname: location.pathname, search: search ? `?${search}` : '', hash: location.hash }, { replace: true })
    if (!CODE_PATTERN.test(code)) return

    saveInviteRef(code)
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
        >
          <InviteBannerCard invite={invite} showCta={!isAuthenticated} onClose={close} />
        </motion.aside>
      ) : null}
    </AnimatePresence>
  )
}
