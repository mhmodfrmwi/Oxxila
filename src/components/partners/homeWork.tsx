// The phase 4 parts of the partner home: the gift banner and «مستني منك».
import { ChevronLeft, CircleHelp, Clapperboard, Gift, MailOpen, MapPin, MessageSquareWarning } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useNow } from '../../hooks/useNow'
import type { HomeBanner, TodoItem } from '../../types/partnerWork'
import { dayLabel, daysTo } from '../../utils/partnerDash'
import { giftPath } from '../../utils/partnerWork'
import { PARTNERS_CAMPAIGNS_PATH, PARTNERS_DELIVERIES_PATH, PARTNERS_PRODUCTS_PATH, partnerTaskPath } from '../../config/routes'
import { AddressDialog } from './AddressDialog'
import { Panel } from './dashParts'
import { Banner, PLink } from './ui'

export function GiftBanner({ banner }: { banner: HomeBanner }) {
  const { t } = useTranslation('hub')
  return (
    <Banner tone="v" icon={Gift} title={t('pWork.home.gift', { product: banner.product })} actions={<PLink kind="w" to={PARTNERS_PRODUCTS_PATH}>{t('pWork.home.giftSee')}</PLink>} />
  )
}

const FORMATS = new Set(['reel', 'post', 'story'])

const ICONS = { gift: Gift, invite: MailOpen, address: MapPin, deliver: Clapperboard, confirm_content: CircleHelp, changes: MessageSquareWarning } as const

/** Where a to-do line goes. */
function todoPath(x: TodoItem) {
  switch (x.kind) {
    case 'gift': return giftPath(x.ref)
    case 'deliver':
    case 'changes': return x.type ? partnerTaskPath(x.type, x.ref) : PARTNERS_DELIVERIES_PATH
    case 'confirm_content': return PARTNERS_DELIVERIES_PATH
    default: return PARTNERS_CAMPAIGNS_PATH
  }
}

export function TodoCard({ items }: { items: TodoItem[] }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const now = useNow()
  const [editing, setEditing] = useState(false)
  const [done, setDone] = useState(false)
  const rows = items.filter((x) => !(done && x.kind === 'address'))
  if (rows.length === 0) return null
  const sub = (x: TodoItem) => {
    const parts = [t(x.kind === 'deliver' || x.kind === 'confirm_content' || x.kind === 'changes' ? `deliv.todo.${x.kind}` : `pWork.todo.${x.kind}`)]
    if (x.until) {
      const left = daysTo(x.until, now)
      parts.push(t(x.kind === 'invite' ? 'pWork.invite.reserved' : 'pWork.until', { date: dayLabel(x.until, lang) }), left <= 0 ? t('pWork.lastDay') : t('pWork.daysLeft', { count: left }))
    }
    return parts.join(' · ')
  }
  const body = (x: TodoItem) => {
    const Icon = ICONS[x.kind]
    return (
      <>
        <span className="pp-ti t-wa"><Icon size={19} strokeWidth={1.8} aria-hidden /></span>
        <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{x.kind === 'confirm_content' && FORMATS.has(x.title) ? t(`deliv.format.${x.title}`) : x.title}</b><span className="pp-m pp-s">{sub(x)}</span></span>
        <ChevronLeft size={16} aria-hidden className="pp-m flex-none ltr:-scale-x-100" />
      </>
    )
  }
  return (
    <Panel className="!pb-2.5" title={t('pWork.todo.title')} side={<span className="pp-tag wa">{rows.length}</span>}>
      <ul className={rows.length > 1 ? 'grid gap-x-8 lg:grid-cols-2' : undefined}>
        {rows.map((x) => (
          <li key={`${x.kind}-${x.ref}`}>
            {x.kind === 'address' ? (
              <button type="button" className="flex w-full items-center gap-3 py-2.5 text-start" onClick={() => setEditing(true)}>{body(x)}</button>
            ) : (
              <Link to={todoPath(x)} className="pp-plain flex items-center gap-3 py-2.5 no-underline">{body(x)}</Link>
            )}
          </li>
        ))}
      </ul>
      {editing ? <AddressDialog onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setDone(true) }} /> : null}
    </Panel>
  )
}

