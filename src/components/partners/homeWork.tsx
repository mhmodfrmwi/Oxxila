// The phase 4 parts of the partner home: the gift banner and «مستني منك».
import { CalendarClock, ChevronLeft, CircleHelp, Clapperboard, Gift, MailOpen, MapPin, MessageSquareWarning } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNow } from '../../hooks/useNow'
import type { HomeBanner, TodoItem } from '../../types/partnerWork'
import { dayLabel, daysTo } from '../../utils/partnerDash'
import { giftPath } from '../../utils/partnerWork'
import { PARTNERS_ADD_CONTENT_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_DELIVERIES_PATH, PARTNERS_PRODUCTS_PATH, partnerTaskPath } from '../../config/routes'
import { cn } from '../../lib/cn'
import { AddressDialog } from './AddressDialog'
import { Banner, PButton, PLink } from './ui'
import '../../styles/partners-work.css'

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

/** «سلّم» opens the add form with this task already chosen. */
function deliverPath(x: TodoItem) {
  if (!x.type) return PARTNERS_DELIVERIES_PATH
  const story = x.formats?.length === 1 && x.formats[0] === 'story'
  return `${PARTNERS_ADD_CONTENT_PATH}?type=${story ? 'story' : 'post'}&kind=${x.type}&item=${x.ref}`
}

export function TodoCard({ items }: { items: TodoItem[] }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const now = useNow()
  const [editing, setEditing] = useState(false)
  const [done, setDone] = useState(false)
  const rows = items.filter((x) => !(done && x.kind === 'address'))
  if (rows.length === 0) return null
  const task = (x: TodoItem) => (x.kind === 'deliver' || x.kind === 'changes') && Boolean(x.need)
  const heading = (x: TodoItem) => {
    if (task(x)) return t(x.kind === 'deliver' ? 'pWork.todoDeliver' : 'pWork.todoChanges', { need: x.need })
    return x.kind === 'confirm_content' && FORMATS.has(x.title) ? t(`deliv.format.${x.title}`) : x.title
  }
  const sub = (x: TodoItem) => t(x.kind === 'deliver' || x.kind === 'confirm_content' || x.kind === 'changes' ? `deliv.todo.${x.kind}` : `pWork.todo.${x.kind}`)
  const when = (x: TodoItem) => {
    if (!x.until) return null
    const left = daysTo(x.until, now)
    const text = x.kind === 'invite'
      ? t('pWork.invite.reserved', { date: dayLabel(x.until, lang) })
      : left <= 7 ? (left <= 0 ? t('pWork.lastDay') : t('pWork.daysLeft', { count: left })) : t('pWork.dueBy', { date: dayLabel(x.until, lang) })
    return (
      <span className={cn('pw-due', left <= 3 && 'warn')}>
        <CalendarClock size={13} aria-hidden />{text}
      </span>
    )
  }
  const action = (x: TodoItem) => t(x.kind === 'deliver' ? 'pWork.deliverNow' : x.kind === 'changes' ? 'pWork.fixNow' : 'pWork.openIt')
  const row = (x: TodoItem) => {
    const Icon = ICONS[x.kind]
    const subLine = task(x) ? [x.title, x.product].filter(Boolean).join(' · ') : sub(x)
    return (
      <div className="pw-it">
        <span className={cn('pw-thumb', x.kind)}><Icon size={20} strokeWidth={1.7} aria-hidden /></span>
        <div className="pw-it-t">
          <b>{heading(x)}</b>
          <span>{subLine}</span>
        </div>
        <div className="pw-it-a">
          {when(x)}
          {x.kind === 'address' ? (
            <PButton size="sm" onClick={() => setEditing(true)}>{action(x)}</PButton>
          ) : (
            <PLink size="sm" kind={x.kind === 'deliver' || x.kind === 'changes' ? 'p' : 'l'} to={x.kind === 'deliver' ? deliverPath(x) : todoPath(x)}>{action(x)}</PLink>
          )}
        </div>
      </div>
    )
  }
  return (
    <section className="pw-wait" aria-label={t('pWork.todo.title')}>
      <div className="pw-wait-h">
        <h2>{t('pWork.todo.title')}</h2>
        <span className="pw-cnt">{rows.length}</span>
        <PLink kind="g" size="sm" to={PARTNERS_DELIVERIES_PATH} className="ms-auto">{t('pHome.allWork')}<ChevronLeft size={15} aria-hidden className="ltr:-scale-x-100" /></PLink>
      </div>
      <ul>
        {rows.map((x) => <li key={`${x.kind}-${x.ref}`}>{row(x)}</li>)}
      </ul>
      {editing ? <AddressDialog onClose={() => setEditing(false)} onSaved={() => { setEditing(false); setDone(true) }} /> : null}
    </section>
  )
}
