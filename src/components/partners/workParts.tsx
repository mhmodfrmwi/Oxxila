// Pieces of the campaigns and products pages: cards, the address box, the timeline, product pickers.
import { CalendarClock, Check, Gift, MapPin, Megaphone, Package, Send, Users, Zap } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import type { PrAddressInfo, ProductItem, TimelineStep, WorkCard, WorkProduct } from '../../types/partnerWork'
import { dayLabel } from '../../utils/partnerDash'
import { cardTitle, daysChip, productName, rewardLine, workDesc, workPath, workStatusPath, workTitle } from '../../utils/partnerWork'
import { PButton, PLink, Tag } from './ui'

export const LoadError = ({ onRetry }: { onRetry: () => void }) => {
  const { t } = useTranslation('hub')
  return <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={onRetry}>{t('retry')}</PButton></div>
}

/** A product picture that falls back to an icon. */
export function Thumb({ src, size = 48 }: { src?: string | null; size?: number }) {
  return (
    <span className="pp-th" style={{ width: size, height: size }}>
      {src ? <img src={src} alt="" loading="lazy" /> : <Package size={Math.round(size / 2.2)} strokeWidth={1.6} aria-hidden />}
    </span>
  )
}

// ── Cards ──

/** One open campaign (or the open PR round, shown as a campaign). */
export function OpenCard({ card }: { card: WorkCard }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const chip = daysChip(t, card.daysLeft)
  const reward = rewardLine(t, card)
  const mine = card.mine && card.mine.status !== 'invited'
  return (
    <article className="pp-card pp-wc flex flex-col gap-3">
      {card.coverImage ? <img src={card.coverImage} alt="" className="pp-cv" loading="lazy" /> : null}
      <div className="flex flex-wrap items-center gap-2">
        {chip ? <Tag tone="wa"><CalendarClock size={13} strokeWidth={1.8} aria-hidden />{chip}</Tag> : null}
        {mine ? <Tag tone="ok">{t(`pWork.status.${card.mine!.status}`)}</Tag> : null}
        {card.invite ? <Tag>{t('pWork.invited')}</Tag> : null}
      </div>
      <div className="min-w-0">
        <h3 className="text-[16px] leading-[1.5] font-semibold">{workTitle(t, card, lang)}</h3>
        <p className="pp-m line-clamp-2">{workDesc(t, card, lang)}</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px]">
        {reward ? <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--pp-ok)]"><Gift size={15} strokeWidth={1.8} aria-hidden /><bdi>{reward}</bdi></span> : null}
        {card.places ? <span className="pp-m inline-flex items-center gap-1.5"><Users size={15} strokeWidth={1.8} aria-hidden />{t('pWork.places', { count: card.places })}</span> : null}
      </div>
      <PLink to={mine ? workStatusPath(card.type, card._id) : workPath(card.type, card._id)} size="sm" full kind={mine ? 'l' : 'p'}>{t(mine ? 'pWork.seeMine' : 'pWork.detailsApply')}</PLink>
    </article>
  )
}

/** A boost: no application and no seats, the extra commission just runs. */
export function BoostCard({ card, onShare }: { card: WorkCard; onShare: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const b = card.boost
  return (
    <article className="pp-card pp-wc flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Tag tone="ok"><Zap size={13} strokeWidth={1.8} aria-hidden />{t('pWork.boost.live')}</Tag>
        {b ? <Tag tone="wa">{t('pWork.boost.extra', { rate: b.extraRate })}</Tag> : null}
      </div>
      <div className="min-w-0">
        <h3 className="text-[16px] leading-[1.5] font-semibold">{cardTitle(card, i18n.language)}</h3>
        {b ? (
          <p className="pp-m">{t('pWork.boost.text', { products: b.products.map((p) => p.name).join(t('listSep')), rate: b.rate, base: b.baseRate })}</p>
        ) : null}
      </div>
      <p className="pp-m pp-s mt-auto">{t('pWork.boost.note')}</p>
      <PButton kind="l" size="sm" icon={Send} onClick={onShare}>{t('dash.shareCode')}</PButton>
    </article>
  )
}

/** The application closed and the partner was not in; he can ask to be reminded. */
export function ClosedCard({ card, remind, busy, onRemind }: { card: WorkCard; remind: boolean; busy: boolean; onRemind: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  return (
    <article className="pp-card pp-wc flex flex-col gap-3">
      <div><Tag tone="gr">{t('pWork.closed.label')}</Tag></div>
      <div className="min-w-0">
        <h3 className="text-[16px] leading-[1.5] font-semibold">{workTitle(t, card, lang)}</h3>
        <p className="pp-m line-clamp-2">{workDesc(t, card, lang)}</p>
      </div>
      <RemindButton on={remind} busy={busy} type={card.type} onClick={onRemind} className="mt-auto" />
    </article>
  )
}

export function RemindButton({ on, busy, type, onClick, className }: { on: boolean; busy: boolean; type: 'campaign' | 'batch'; onClick: () => void; className?: string }) {
  const { t } = useTranslation('hub')
  return (
    <PButton kind={on ? 'w' : 'l'} size="sm" icon={on ? Check : undefined} loading={busy} aria-pressed={on} className={cn(on && 'pp-reminded', className)} onClick={onClick}>
      {t(on ? 'pWork.closed.reminded' : type === 'batch' ? 'pWork.closed.remindBatch' : 'pWork.closed.remind')}
    </PButton>
  )
}

/** The invitation on top of the open campaigns. */
export function InviteBanner({ card }: { card: WorkCard }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const inv = card.invite!
  return (
    <section role="status" className="pp-bn v">
      <Megaphone size={22} strokeWidth={1.7} aria-hidden className="pp-bn-i" />
      <div className="min-w-0 flex-[1_1_240px]">
        <div className="text-[15px] font-semibold">{t('pWork.invite.banner', { title: workTitle(t, card, lang) })}</div>
        {inv.message ? <div className="text-[#4d4778]">«{inv.message}»</div> : null}
        <div className="text-[#4d4778]">{t('pWork.invite.reserved', { date: dayLabel(inv.reservedUntil, lang) })}</div>
      </div>
      <PLink to={`${workPath(card.type, card._id)}/invite`} kind="w">{t('pWork.invite.see')}</PLink>
    </section>
  )
}

// ── Pieces of the detail pages ──

/** "هيوصلك على": the saved address, or a prompt to add one. */
export function AddressBox({ info, onChange }: { info: PrAddressInfo; onChange: () => void }) {
  const { t } = useTranslation('hub')
  return (
    <div className="pp-ab">
      <MapPin size={18} strokeWidth={1.7} aria-hidden className="mt-0.5 flex-none text-[var(--pp-link)]" />
      <div className="min-w-0 flex-1">
        <div className="pp-m pp-s">{t('pWork.addr.shipTo')}</div>
        {info.set ? <b className="block font-semibold"><bdi>{info.line}</bdi> <span className="pp-m font-normal">· <bdi dir="ltr">{info.phoneMasked}</bdi></span></b> : <span>{t('pWork.addr.none')}</span>}
      </div>
      <PButton kind="g" size="sm" onClick={onChange}>{t(info.set ? 'pWork.addr.change' : 'pWork.addr.add')}</PButton>
    </div>
  )
}

export function Consent({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  const { t } = useTranslation('hub')
  const id = useId()
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5">
      <input id={id} type="checkbox" className="pp-check mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{t('pWork.consent')}</span>
    </label>
  )
}

/** A text box with its own title and hint. */
export function Area({ label, hint, error, value, onChange, placeholder, max, rows = 3 }: {
  label: string
  hint?: string
  error?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  max: number
  rows?: number
}) {
  const id = useId()
  return (
    <label className="pp-f" htmlFor={id}>
      {label}
      {hint ? <span className="pp-m pp-s font-normal">{hint}</span> : null}
      <textarea id={id} className="pp-in pp-ta" rows={rows} maxLength={max} value={value} placeholder={placeholder} aria-invalid={error ? true : undefined} onChange={(e) => onChange(e.target.value)} />
      {error ? <span role="alert" className="pp-err">{error}</span> : null}
    </label>
  )
}

/** A heading with a body, for the sections of a campaign. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="pp-h2">{title}</h2>
      {children}
    </section>
  )
}

export function Facts({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl>
      {rows.map((r) => (
        <div key={r.label} className="pp-kv"><dt className="pp-m">{r.label}</dt><dd><bdi>{r.value}</bdi></dd></div>
      ))}
    </dl>
  )
}

export function Bullets({ items, tone }: { items: string[]; tone: 'yes' | 'no' }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((x) => (
        <li key={x} className="flex items-start gap-2.5">
          <span aria-hidden className={cn('mt-[9px] size-1.5 flex-none rounded-full', tone === 'yes' ? 'bg-[var(--pp-ok)]' : 'bg-[var(--pp-no)]')} />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  )
}

/** Radio cards for the product the partner picks. A product with no free stock is not offered. */
export function ProductPicker({ products, value, onChange, label }: { products: WorkProduct[]; value: string; onChange?: (id: string) => void; label: string }) {
  const { t, i18n } = useTranslation('hub')
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => {
        const on = value === p._id
        return (
          <button
            key={p._id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={!p.available || !onChange}
            className={cn('pp-pk', on && 'on')}
            onClick={() => onChange?.(p._id)}
          >
            <Thumb src={p.image} size={56} />
            <span className="min-w-0 flex-1 text-start">
              <b className="block font-semibold">{productName(p, i18n.language)}</b>
              <span className="pp-m pp-s block">{p.tagline}</span>
            </span>
            {on ? <Tag tone="ok">{t('pWork.picked')}</Tag> : p.available ? <Tag tone="ok">{t('pWork.available')}</Tag> : <Tag tone="gr">{t('pWork.soldOut')}</Tag>}
          </button>
        )
      })}
    </div>
  )
}

/** قدّمت · بنراجع · النتيجة · الشحن · التسليم */
export function Timeline({ steps, current }: { steps: TimelineStep[]; current: TimelineStep['key'] | null }) {
  const { t, i18n } = useTranslation('hub')
  return (
    <ol className="pp-tl" aria-label={t('pWork.tl.aria')}>
      {steps.map((s, i) => (
        <li key={s.key} className={cn(s.done && 'done', s.key === current && 'now')}>
          <span className="pp-tl-n">{s.done ? <Check size={15} strokeWidth={2.6} aria-hidden /> : i + 1}</span>
          <b className="block text-[13px] font-semibold">{t(`pWork.tl.${s.key}`)}</b>
          <span className="pp-m block text-xs">{s.at ? dayLabel(s.at, i18n.language) : s.key === 'deliver' ? t('pWork.tl.deliverNote') : ''}</span>
        </li>
      ))}
    </ol>
  )
}

/** The items of one order or gift: picture, name, quantity. */
export function ItemsLine({ items }: { items: ProductItem[] }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Thumb src={items[0]?.image} />
      <b className="min-w-0 truncate font-semibold">{items.map((i) => (i.qty > 1 ? `${i.name} × ${i.qty}` : i.name)).join(' + ')}</b>
    </span>
  )
}
