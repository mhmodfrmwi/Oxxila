// The phase 4 parts of the partner home: the gift banner and «مستني منك».
import { ChevronLeft, Gift, MailOpen, MapPin } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useNow } from '../../hooks/useNow'
import type { HomeBanner, TodoItem } from '../../types/partnerWork'
import { dayLabel, daysTo } from '../../utils/partnerDash'
import { giftPath } from '../../utils/partnerWork'
import { PARTNERS_CAMPAIGNS_PATH, PARTNERS_PRODUCTS_PATH } from '../../config/routes'
import { AddressDialog } from './AddressDialog'
import { Panel } from './dashParts'
import { Banner, PLink, SoftIcon } from './ui'

export function GiftBanner({ banner }: { banner: HomeBanner }) {
  const { t } = useTranslation('hub')
  return (
    <Banner tone="v" icon={Gift} title={t('pWork.home.gift', { product: banner.product })} actions={<PLink kind="w" to={PARTNERS_PRODUCTS_PATH}>{t('pWork.home.giftSee')}</PLink>} />
  )
}

const ICONS = { gift: Gift, invite: MailOpen, address: MapPin } as const

export function TodoCard({ items }: { items: TodoItem[] }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const now = useNow()
  const [editing, setEditing] = useState(false)
  const [done, setDone] = useState(false)
  const rows = items.filter((x) => !(done && x.kind === 'address'))
  if (rows.length === 0) return null
  const sub = (x: TodoItem) => {
    const parts = [t(`pWork.todo.${x.kind}`)]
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
        <SoftIcon icon={Icon} on size={40} />
        <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{x.title}</b><span className="pp-m pp-s">{sub(x)}</span></span>
        <ChevronLeft size={16} aria-hidden className="pp-m flex-none ltr:-scale-x-100" />
      </>
    )
  }
  return (
    <Panel title={t('pWork.todo.title')} side={<span className="pp-tag">{rows.length}</span>}>
      <ul className="pp-lines">
        {rows.map((x) => (
          <li key={`${x.kind}-${x.ref}`}>
            {x.kind === 'address' ? (
              <button type="button" className="flex w-full items-center gap-3 py-2.5 text-start" onClick={() => setEditing(true)}>{body(x)}</button>
            ) : (
              <Link to={x.kind === 'gift' ? giftPath(x.ref) : PARTNERS_CAMPAIGNS_PATH} className="pp-plain flex items-center gap-3 py-2.5 no-underline">{body(x)}</Link>
            )}
          </li>
        ))}
      </ul>
      {editing ? <AddressDialog onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setDone(true) }} /> : null}
    </Panel>
  )
}

