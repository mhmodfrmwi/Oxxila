// Pieces of the campaigns and products pages: cards, the address box, the timeline, product pickers.
import { ArrowLeft, BellRing, CalendarClock, Check, Clapperboard, Gift, Lightbulb, MapPin, Megaphone, Package, PackageCheck, Send, ShoppingBag, Sparkles, Users, Zap } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import type { PrAddressInfo, ProductItem, TimelineStep, WorkCard, WorkProduct } from '../../types/partnerWork'
import { dayLabel, egp } from '../../utils/partnerDash'
import { cardTitle, daysChip, hasBundle, productName, rewardLine, workDesc, workPath, workStatusPath, workTitle } from '../../utils/partnerWork'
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

/** The top of a work card: the campaign's photo, or a picture of what the work is. */
export function WorkTop({ card, big, children }: { card: WorkCard; big?: boolean; children?: ReactNode }) {
  const { t } = useTranslation('hub')
  return (
    <div className={cn('pp-wt', !card.coverImage && 'bare', big && 'big')}>
      {card.coverImage ? <img src={card.coverImage} alt="" loading="lazy" /> : null}
      <span className="pp-pill !bg-[var(--pp-card)] text-[13px]">{t(`pWork.kind.${card.type === 'batch' ? 'product' : card.kind}`)}</span>
      <span className="flex flex-wrap gap-1.5">{children}</span>
    </div>
  )
}

export type OfferKind = 'content' | 'sales' | 'product' | 'boost'
const offerKind = (card: Pick<WorkCard, 'type' | 'kind'>): OfferKind => (card.type === 'batch' ? 'product' : card.kind)
const KIND_ICON = { content: Clapperboard, sales: ShoppingBag, product: Gift, boost: Zap } as const

/** The start block of an offer row: the kind and a gently tinted icon. */
function OfferLead({ kind }: { kind: OfferKind }) {
  const { t } = useTranslation('hub')
  const Icon = KIND_ICON[kind]
  return (
    <div className={cn('pc-ov', `k-${kind}`)}>
      <span className="pc-kt">{t(`pWork.kind.${kind}`)}</span>
      <Icon size={34} strokeWidth={1.5} aria-hidden />
    </div>
  )
}

/** One open campaign (or the open PR round, shown as a campaign) as a full-width row. */
export function OpenCard({ card }: { card: WorkCard }) {
  return card.type === 'batch' ? <FreeProductCard card={card} /> : <CampaignRow card={card} />
}

function CampaignRow({ card }: { card: WorkCard }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const chip = daysChip(t, card.daysLeft)
  const reward = rewardLine(t, card)
  const mine = card.mine && card.mine.status !== 'invited'
  const left = card.placesLeft ?? card.places
  const kind = offerKind(card)
  return (
    <article className="pc-offer">
      <OfferLead kind={kind} />
      <div className="pc-oc">
        <h3>{workTitle(t, card, lang)}</h3>
        <p className="line-clamp-2">{workDesc(t, card, lang)}</p>
        <div className="pc-facts">
          {left ? <span><Users size={15} strokeWidth={1.8} aria-hidden />{t('pWork.placesLeft', { count: left })}</span> : null}
          {card.applyUntil ? <span><CalendarClock size={15} strokeWidth={1.8} aria-hidden />{chip && (card.daysLeft ?? 9) <= 5 ? chip : t('pWork.applyUntil', { date: dayLabel(card.applyUntil, lang) })}</span> : chip ? <span><CalendarClock size={15} strokeWidth={1.8} aria-hidden />{chip}</span> : null}
          {hasBundle(card) ? <span><Package size={15} strokeWidth={1.8} aria-hidden />{t('pWork.shipsProduct')}</span> : null}
          {mine ? <Tag tone="ok">{t(`pWork.status.${card.mine!.status}`)}</Tag> : null}
          {card.invite ? <Tag>{t('pWork.invited')}</Tag> : null}
        </div>
      </div>
      <div className={cn('pc-og', !mine && 'hot')}>
        {reward ? <Prize card={card} /> : <span />}
        <PLink to={mine ? workStatusPath(card.type, card._id) : workPath(card.type, card._id)} full kind={mine ? 'l' : 'p'}>
          {t(mine ? 'pWork.seeMine' : card.type === 'batch' ? 'pWork.sendIdea' : 'pWork.apply')}
          {mine ? null : <ArrowLeft size={16} strokeWidth={2} aria-hidden className="pc-go" />}
        </PLink>
      </div>
    </article>
  )
}

/** «قدّم بفكرة»: a free PR product, with its own look so nobody takes it for a campaign. */
export function FreeProductCard({ card }: { card: WorkCard }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const mine = card.mine && card.mine.status !== 'invited'
  const chip = daysChip(t, card.daysLeft)
  const left = card.placesLeft ?? card.places
  const shots = card.reward.bundle.filter((b) => b.image).slice(0, 4)
  const names = card.reward.bundle.map((b) => b.name).join(t('listSep'))
  const steps = [{ icon: Lightbulb, key: 'step1' }, { icon: Sparkles, key: 'step2' }, { icon: PackageCheck, key: 'step3' }] as const
  return (
    <article className="pc-free">
      <div className="pc-free-top"><Gift size={16} strokeWidth={2} aria-hidden />{t('pWork.free.tag')}</div>
      <div className="pc-free-body">
        <div className={cn('pc-free-pics', `n${Math.max(1, shots.length)}`)} aria-label={names || undefined}>
          {shots.length ? shots.map((b) => <span key={b.name}><img src={b.image!} alt="" loading="lazy" /></span>) : card.coverImage ? <span><img src={card.coverImage} alt="" loading="lazy" /></span> : <span className="bare"><Package size={44} strokeWidth={1.4} aria-hidden /></span>}
        </div>
        <div className="pc-free-main">
          <h3>{workTitle(t, card, lang)}</h3>
          <p>{t('pWork.free.line')}</p>
          <ol className="pc-free-steps" aria-label={t('pWork.free.stepsAria')}>
            {steps.map(({ icon: Icon, key }, i) => (
              <li key={key}><span className="pc-free-n"><Icon size={15} strokeWidth={1.9} aria-hidden /></span><span><small>{i + 1}</small>{t(`pWork.free.${key}`)}</span></li>
            ))}
          </ol>
          <div className="pc-facts">
            {chip ? <span><CalendarClock size={15} strokeWidth={1.8} aria-hidden />{card.daysLeft !== null && card.daysLeft > 0 ? t('pWork.free.daysLeft', { count: card.daysLeft }) : chip}</span> : card.applyUntil ? <span><CalendarClock size={15} strokeWidth={1.8} aria-hidden />{t('pWork.applyUntil', { date: dayLabel(card.applyUntil, lang) })}</span> : null}
            {left ? <span><Users size={15} strokeWidth={1.8} aria-hidden />{t('pWork.free.pieces', { count: left })}</span> : null}
            {mine ? <Tag tone="ok">{t(`pWork.status.${card.mine!.status}`)}</Tag> : null}
            {card.invite ? <Tag>{t('pWork.invited')}</Tag> : null}
          </div>
        </div>
      </div>
      <div className="pc-free-cta">
        <PLink to={mine ? workStatusPath(card.type, card._id) : workPath(card.type, card._id)} full kind={mine ? 'l' : 'p'}>
          {t(mine ? 'pWork.seeMine' : 'pWork.free.cta')}
          {mine ? null : <ArrowLeft size={16} strokeWidth={2} aria-hidden className="pc-go" />}
        </PLink>
      </div>
    </article>
  )
}

/** What the partner gets, made to be seen: the cash big, the product as a gift with its picture. */
function Prize({ card }: { card: WorkCard }) {
  const { t } = useTranslation('hub')
  const { cash, bundle, productChoice } = card.reward
  const first = bundle[0]
  const more = bundle.length - 1
  return (
    <div className="pc-prize">
      <span className="pc-prize-l"><Gift size={14} strokeWidth={2} aria-hidden />{t('pWork.rewardLabel')}</span>
      {card.type === 'batch' ? (
        <b className="pc-cash sm">{t('pWork.rewardChoice', { count: productChoice || 3 })}</b>
      ) : cash > 0 ? (
        <b className="pc-cash"><bdi>{egp(t, cash)}</bdi></b>
      ) : null}
      {card.type !== 'batch' && first ? (
        <span className="pc-gift" title={bundle.map((b) => b.name).join(t('listSep'))}>
          <span className="pc-gift-i">{first.image ? <img src={first.image} alt="" loading="lazy" /> : <Package size={16} strokeWidth={1.8} aria-hidden />}</span>
          <span className="pc-gift-t">
            <small>{t(cash > 0 ? 'pWork.plusGift' : 'pWork.giftForYou')}</small>
            <span dir="auto">{first.qty > 1 ? `${first.name} × ${first.qty}` : first.name}{more > 0 ? ` ${t('pWork.andMore', { count: more })}` : ''}</span>
          </span>
        </span>
      ) : null}
    </div>
  )
}

/** A boost: no application and no seats, the extra commission just runs. */
export function BoostCard({ card, onShare }: { card: WorkCard; onShare: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const b = card.boost
  return (
    <article className="pc-offer">
      <OfferLead kind="boost" />
      <div className="pc-oc">
        <h3>{cardTitle(card, i18n.language)}</h3>
        {b ? <p className="line-clamp-2">{t('pWork.boost.text', { products: b.products.map((p) => p.name).join(t('listSep')), rate: b.rate, base: b.baseRate })}</p> : null}
        <div className="pc-facts">
          <span><Zap size={15} strokeWidth={1.8} aria-hidden />{t('pWork.boost.live')}</span>
          <span><Check size={15} strokeWidth={1.8} aria-hidden />{t('pWork.boostNoApply')}</span>
        </div>
      </div>
      <div className="pc-og">
        {b ? <div className="pc-rw">{t('pWork.rewardLabel')}<b>{t('pWork.boostExtra', { rate: b.extraRate })}</b></div> : <span />}
        <PButton kind="l" icon={Send} full onClick={onShare}>{t('dash.shareCode')}</PButton>
      </div>
    </article>
  )
}

/** The application closed and the partner was not in; he can ask to be reminded. */
export function ClosedCard({ card, remind, busy, onRemind }: { card: WorkCard; remind: boolean; busy: boolean; onRemind: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  return (
    <article className="pc-closed">
      <BellRing size={18} strokeWidth={1.8} aria-hidden className="pc-ci" />
      <div className="min-w-0 flex-1">
        <b className="block truncate font-semibold">{workTitle(t, card, lang)}</b>
        <span className="pp-m pp-s">{t('pWork.closed.label')}</span>
      </div>
      <RemindButton on={remind} busy={busy} type={card.type} onClick={onRemind} />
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
        {inv.message ? <div className="text-[var(--pp-body)]">«{inv.message}»</div> : null}
        <div className="text-[var(--pp-body)]">{t('pWork.invite.reserved', { date: dayLabel(inv.reservedUntil, lang) })}</div>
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

export function Consent({ checked, onChange, text }: { checked: boolean; onChange: (value: boolean) => void; text?: string }) {
  const { t } = useTranslation('hub')
  const id = useId()
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5">
      <input id={id} type="checkbox" className="pp-check mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{text ?? t('pWork.consent')}</span>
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
    <div role="radiogroup" aria-label={label} className="grid gap-2.5 sm:grid-cols-2">
      {products.map((p) => {
        const on = value === p._id
        return (
          <button
            key={p._id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={!p.available || !onChange}
            className={cn('pp-pk', on && 'on', !p.available && 'off')}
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
