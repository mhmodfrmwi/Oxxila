// src/components/layout/AccountDropdown.tsx
import { ChevronRight, LogOut, Sparkles } from 'lucide-react'
import { useEffect, useId, useRef, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { accountNavSections, isAccountNavActive } from '../../config/accountNav'
import { ACCOUNT_REWARDS_PATH, MY_ACCOUNT_PATH } from '../../config/routes'
import { useLoyaltySummary } from '../../hooks/useLoyaltySummary'
import { cn } from '../../lib/cn'
import { UserAvatar } from '../account/UserAvatar'
import { focusRingClasses } from '../ui/interactionStyles'

interface AccountDropdownProps {
  open: boolean
  onClose: () => void
  /** Root that contains the trigger + menu — clicks inside do not close. */
  rootRef: RefObject<HTMLElement | null>
  name: string
  email?: string
  avatarSrc?: string
  avatarLoading?: boolean
  onLogout: () => void
  loggingOut?: boolean
  className?: string
  /** Optional stable id for aria-controls on the trigger. */
  id?: string
}

export function AccountDropdown({
  open,
  onClose,
  rootRef,
  name,
  email,
  avatarSrc,
  avatarLoading = false,
  onLogout,
  loggingOut = false,
  className,
  id,
}: AccountDropdownProps) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const generatedId = useId()
  const menuId = id ?? generatedId
  const panelRef = useRef<HTMLDivElement>(null)
  const { summary } = useLoyaltySummary()

  useEffect(() => {
    if (!open) return

    const panel = panelRef.current
    const firstItem = panel?.querySelector<HTMLElement>('[role="menuitem"]')
    firstItem?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        const trigger = rootRef.current?.querySelector<HTMLElement>('button[aria-haspopup="menu"]')
        trigger?.focus()
        return
      }

      if (
        !panel ||
        (event.key !== 'ArrowDown' &&
          event.key !== 'ArrowUp' &&
          event.key !== 'Home' &&
          event.key !== 'End')
      ) {
        return
      }

      const items = Array.from(panel.querySelectorAll<HTMLElement>('[role="menuitem"]'))
      if (items.length === 0) return

      const currentIndex = items.indexOf(document.activeElement as HTMLElement)
      event.preventDefault()

      if (event.key === 'Home') {
        items[0]?.focus()
        return
      }
      if (event.key === 'End') {
        items[items.length - 1]?.focus()
        return
      }

      const delta = event.key === 'ArrowDown' ? 1 : -1
      const nextIndex =
        currentIndex < 0 ? 0 : (currentIndex + delta + items.length) % items.length
      items[nextIndex]?.focus()
    }

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (rootRef.current?.contains(target)) return
      onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open, onClose, rootRef])

  return (
    <div
      ref={panelRef}
      id={menuId}
      role="menu"
      aria-label={t('nav.accountMenu')}
      hidden={!open}
      className={cn(
        'absolute end-0 top-[calc(100%+0.625rem)] z-50 w-[17.5rem] max-w-[calc(100vw-2rem)]',
        'overflow-hidden rounded-3xl border border-border-subtle bg-card shadow-xl',
        className,
      )}
    >
      {/* Identity header — the whole block opens the account page. */}
      <Link
        role="menuitem"
        to={MY_ACCOUNT_PATH}
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        className={cn(
          'group flex items-center gap-3 bg-gradient-to-b from-accent/10 to-transparent px-4 pb-3 pt-4 transition-colors',
          'hover:from-accent/15',
          focusRingClasses,
        )}
      >
        <span className="shrink-0 rounded-full ring-2 ring-accent/30 ring-offset-2 ring-offset-card">
          <UserAvatar name={name} src={avatarSrc} size="sm" className="h-12 w-12 text-base" alt={name} loading={avatarLoading} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col items-start gap-1 text-start leading-tight">
          <span className="w-full truncate font-display text-base font-semibold text-primary-text">{name}</span>
          {email ? (
            <span className="w-full truncate text-xs text-secondary-text" dir="ltr" style={{ textAlign: 'start' }}>
              {email}
            </span>
          ) : null}
          <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-accent">
            {t('loyalty.menu.viewAccount')}
            <ChevronRight
              size={12}
              aria-hidden
              className="transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
            />
          </span>
        </span>
      </Link>

      {/* "Your points" — brand gradient so it stands out and nudges people to the rewards hub. */}
      <Link
        role="menuitem"
        to={ACCOUNT_REWARDS_PATH}
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        data-tour="points-strip"
        className={cn(
          'group mx-3 mb-1 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#7b65fb] via-[#8f7bff] to-[#b78cff] p-3 text-white shadow-[0_8px_20px_-8px_rgba(123,101,251,0.7)] transition-[filter] hover:brightness-110',
          focusRingClasses,
        )}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
          <Sparkles size={19} aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="text-xs text-white/85">{t('loyalty.menu.yourPoints')}</span>
          {summary ? (
            <span className="mt-0.5 flex items-baseline gap-1.5">
              <span dir="ltr" className="text-2xl font-extrabold tabular-nums">
                {summary.balance.toLocaleString('en-US')}
              </span>
              <span className="text-xs text-white/85">{t('loyalty.menu.unit')}</span>
            </span>
          ) : (
            <span className="mt-1 h-6 w-14 animate-pulse rounded-md bg-white/25" aria-hidden />
          )}
          {summary && summary.pending > 0 ? (
            <span className="mt-0.5 text-[11px] text-white/85">{t('loyalty.menu.pending', { count: summary.pending })}</span>
          ) : summary && summary.balance === 0 ? (
            <span className="mt-0.5 truncate text-[11px] text-white/85">{t('loyalty.menu.zeroHint')}</span>
          ) : null}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#6b55f0]">
          {summary && summary.balance === 0 ? t('loyalty.menu.earn') : t('loyalty.menu.redeem')}
          <ChevronRight size={13} aria-hidden className="rtl:-scale-x-100" />
        </span>
      </Link>

      <div className="flex flex-col gap-1 p-2">
        {accountNavSections(Boolean(summary?.hasPartnerPortal)).map((section) => (
          <div key={section.id} role="group" aria-label={t(section.labelKey)}>
            <p className="px-3 pb-1 pt-2 text-[11px] uppercase tracking-[0.08em] text-secondary-text/80">
              {t(section.labelKey)}
            </p>
            <ul className="flex flex-col" role="none">
              {section.items.map((item) => {
                const Icon = item.icon
                const active = isAccountNavActive(item, pathname)
                return (
                  <li key={item.id} role="none">
                    <Link
                      role="menuitem"
                      to={item.to}
                      tabIndex={open ? 0 : -1}
                      onClick={onClose}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors',
                        active
                          ? 'bg-accent/10 text-accent'
                          : 'text-primary-text hover:bg-accent/10 hover:text-accent',
                        focusRingClasses,
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex size-9 shrink-0 items-center justify-center rounded-xl',
                          active ? 'bg-button-primary text-on-emphasis' : 'bg-input text-current',
                        )}
                      >
                        <Icon size={17} strokeWidth={1.6} aria-hidden />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col text-start leading-tight">
                        <span className="truncate font-serif text-sm">{t(item.labelKey)}</span>
                        <span className="mt-0.5 truncate text-[11px] text-secondary-text">
                          {t(item.hintKey)}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-border-subtle p-2">
        <button
          type="button"
          role="menuitem"
          tabIndex={open ? 0 : -1}
          onClick={onLogout}
          disabled={loggingOut}
          aria-busy={loggingOut}
          className={cn(
            'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start text-sm transition-colors',
            'text-support-error hover:bg-support-error/10',
            focusRingClasses,
            loggingOut && 'pointer-events-none opacity-60',
          )}
        >
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-support-error/10">
            <LogOut size={17} strokeWidth={1.6} aria-hidden className="rtl:-scale-x-100" />
          </span>
          {loggingOut ? t('nav.loggingOut') : t('nav.logOut')}
        </button>
      </div>
    </div>
  )
}
