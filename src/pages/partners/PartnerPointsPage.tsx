// Points: the store points the partner has, what they can be swapped for, and where they came from. Not commission money.
import { Check, Copy, Gift, Package, ShoppingBag, Star, Ticket, Trophy, Truck, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getMyLoyalty, redeemReward } from '../../api/loyalty'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { PButton, PDialog, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { HOME_PATH, PARTNERS_CHALLENGES_PATH } from '../../config/routes'
import { useCart } from '../../context/CartContext'
import { useToast } from '../../context/ToastContext'
import { refreshLoyaltySummary } from '../../hooks/useLoyaltySummary'
import { useRewardLabel } from '../../hooks/useRewardLabel'
import type { ApiReward, MyLoyalty, MyRewardCoupon, RedeemResult, RewardType } from '../../types/loyalty'
import { dayLabel, egp, isArabic, num } from '../../utils/partnerDash'
import { resolveProductImageUrl } from '../../utils/productImage'
import '../../styles/partners-home.css'
import '../../styles/partners-points.css'

const ICON: Record<RewardType, LucideIcon> = { fixed: Ticket, percentage: Ticket, freeShipping: Truck, freeProduct: Package }
const soldOut = (r: ApiReward) => r.type === 'freeProduct' && (!r.product?.isActive || (r.product.stock ?? 0) <= 0)

export function PartnerPointsPage() {
  const { t } = useTranslation('hub')
  const { data, failed, reload, setData } = useLoad(getMyLoyalty, [], 'points')
  return (
    <DashPage title={t('dash.points')} sub={t('pPoints.sub')}>
      {failed && !data ? <div role="alert" className="pp-alert flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="w" size="sm" onClick={reload}>{t('retry')}</PButton></div> : null}
      {!data && !failed ? <><Skeleton className="h-44" /><Skeleton className="h-72" /></> : null}
      {data ? <Points data={data} reload={reload} onBalance={(balance) => setData((d) => (d ? { ...d, balance } : d))} /> : null}
    </DashPage>
  )
}

function Points({ data, reload, onBalance }: { data: MyLoyalty; reload: () => void; onBalance: (balance: number) => void }) {
  const { t, i18n } = useTranslation('hub')
  const ar = isArabic(i18n.language)
  const toast = useToast()
  const { rememberCoupon } = useCart()
  const [ask, setAsk] = useState<ApiReward | null>(null)
  const [done, setDone] = useState<RedeemResult | null>(null)
  const [busy, setBusy] = useState(false)
  const nameOf = (r: { nameAr: string; nameEn: string }) => (ar ? r.nameAr : r.nameEn)

  async function swap(reward: ApiReward) {
    setBusy(true)
    try {
      const { data: result } = await redeemReward(reward._id)
      setAsk(null)
      if (result) {
        // The store puts it on the next bag that qualifies.
        rememberCoupon(result.coupon.code)
        setDone(result)
        onBalance(result.balance)
      }
      void refreshLoyaltySummary()
      reload()
    } catch {
      setAsk(null)
      toast.error(t('pPoints.failed'))
      reload()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Top data={data} nameOf={nameOf} onSwap={setAsk} />
      {data.myRewards.length ? (
        <Panel title={t('pPoints.readyTitle')} side={<span className="pp-m pp-s">{t('pPoints.readySub')}</span>}>
          <ul className="grid gap-3 lg:grid-cols-2">{data.myRewards.map((c) => <Coupon key={c._id} c={c} />)}</ul>
        </Panel>
      ) : null}
      <section data-pt="points-rewards" aria-labelledby="pt-swap">
        <h2 id="pt-swap" className="pp-h2 mb-3">{t('pPoints.swapTitle')}</h2>
        {data.rewards.length === 0 ? <p className="pp-card pp-m !py-9 text-center">{t('pPoints.noRewards')}</p> : (
          <ul className="pt-grid">{data.rewards.map((r) => <RewardTile key={r._id} r={r} balance={data.balance} name={nameOf(r)} onSwap={() => setAsk(r)} />)}</ul>
        )}
      </section>
      <div className="pp-side">
        <div><History data={data} nameOf={nameOf} /></div>
        <aside><Earn data={data} /></aside>
      </div>

      {ask ? (
        <PDialog
          title={t('pPoints.askTitle')}
          lead={nameOf(ask)}
          onClose={() => { if (!busy) setAsk(null) }}
          footer={<><PButton loading={busy} onClick={() => void swap(ask)}>{t('pPoints.askYes')}</PButton><PButton kind="l" disabled={busy} onClick={() => setAsk(null)}>{t('pPoints.askNo')}</PButton></>}
        >
          <dl className="pt-sum">
            <div><dt>{t('pPoints.willPay')}</dt><dd>{t('pPoints.count', { count: ask.pointsCost, n: num(ask.pointsCost) })}</dd></div>
            <div><dt>{t('pPoints.willStay')}</dt><dd>{t('pPoints.count', { count: data.balance - ask.pointsCost, n: num(data.balance - ask.pointsCost) })}</dd></div>
            <div><dt>{t('pPoints.valid')}</dt><dd>{t('pPoints.days', { count: ask.validityDays })}</dd></div>
            {ask.minOrderAmount > 0 ? <div><dt>{t('pPoints.minOrder')}</dt><dd>{egp(t, ask.minOrderAmount)}</dd></div> : null}
          </dl>
        </PDialog>
      ) : null}
      {done ? (
        <PDialog
          title={t('pPoints.doneTitle')}
          lead={nameOf(done.reward)}
          onClose={() => setDone(null)}
          footer={<><PLink to={HOME_PATH} icon={ShoppingBag}>{t('pPoints.toStore')}</PLink><PButton kind="l" onClick={() => setDone(null)}>{t('pPoints.later')}</PButton></>}
        >
          <CodeLine code={done.coupon.code} />
          <p className="mt-3.5 flex items-start gap-2"><Check size={18} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 shrink-0" />{t('pPoints.doneText', { date: dayLabel(done.coupon.expiresAt, i18n.language) })}</p>
        </PDialog>
      ) : null}
    </>
  )
}

/** The balance, and the reward within reach: the best one it covers, or the nearest one it does not. */
function Top({ data, nameOf, onSwap }: { data: MyLoyalty; nameOf: (r: ApiReward) => string; onSwap: (r: ApiReward) => void }) {
  const { t } = useTranslation('hub')
  const list = data.rewards.filter((r) => !soldOut(r)).sort((a, b) => a.pointsCost - b.pointsCost)
  const next = list.find((r) => r.pointsCost > data.balance)
  const best = list.filter((r) => r.pointsCost <= data.balance).at(-1)
  const goal = next ?? best
  return (
    <section data-pt="points-balance" className={goal ? 'pp-lilac pt-top' : 'pp-lilac pt-top alone'}>
      <div>
        <div className="text-[var(--pp-body)]">{t('pPoints.yours')}</div>
        <div className="ph-amount"><b>{num(data.balance)}</b> <span>{t('pPoints.word', { count: data.balance })}</span></div>
        <ul className="ph-chips">
          {data.pending ? <li>{t('pPoints.pending')} <b>{num(data.pending)}</b></li> : null}
          <li>{t('pPoints.lifetime')} <b>{num(data.lifetime)}</b></li>
        </ul>
        <p className="mt-3 text-[13.5px] text-[var(--pp-body)]">{t('pPoints.apart')}</p>
      </div>
      {goal ? (
        <div className="pt-next">
          <span className="pp-m pp-s">{t(next ? 'pPoints.nearest' : 'pPoints.canTake')}</span>
          <div className="mt-2 flex items-center gap-3"><Pic r={goal} /><b className="line-clamp-2 min-w-0 flex-1 text-[15.5px] font-semibold">{nameOf(goal)}</b></div>
          {next ? (
            <>
              <Bar r={next} balance={data.balance} label={nameOf(next)} />
              <span className="pp-s">{t('pPoints.missing', { count: next.pointsCost - data.balance, n: num(next.pointsCost - data.balance) })}</span>
            </>
          ) : null}
          {best ? <PButton icon={Gift} full className="mt-3.5" onClick={() => onSwap(best)}>{next ? t('pPoints.takeNow', { name: nameOf(best) }) : t('pPoints.swap')}</PButton> : null}
        </div>
      ) : null}
    </section>
  )
}

function Pic({ r }: { r: ApiReward }) {
  const Icon = ICON[r.type]
  const image = r.type === 'freeProduct' ? r.product?.images?.[0] : null
  return image ? <img src={resolveProductImageUrl(image, 160) || image} alt="" loading="lazy" className="pt-pic" /> : <span className="pt-pic"><Icon size={24} strokeWidth={1.7} aria-hidden /></span>
}

function Bar({ r, balance, label }: { r: ApiReward; balance: number; label: string }) {
  const percent = Math.min(100, Math.round((balance / Math.max(1, r.pointsCost)) * 100))
  return <div className="pt-bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${percent}%` }} /></div>
}

function RewardTile({ r, balance, name, onSwap }: { r: ApiReward; balance: number; name: string; onSwap: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const label = useRewardLabel()
  const missing = Math.max(0, r.pointsCost - balance)
  const out = soldOut(r)
  const about = (isArabic(i18n.language) ? r.descriptionAr : r.descriptionEn) || label(r)
  return (
    <li className="pp-card pt-tile">
      <div className="flex items-start gap-3">
        <Pic r={r} />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[15.5px] leading-snug font-semibold">{name}</h3>
          {about && about !== name ? <p className="pp-m pp-s line-clamp-2">{about}</p> : null}
        </div>
      </div>
      {r.audience === 'partners' ? <span className="mt-2.5"><Tag>{t('pPoints.partnersOnly')}</Tag></span> : null}
      <div className="mt-auto pt-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <b className="font-semibold text-[var(--pp-plum)]">{t('pPoints.count', { count: r.pointsCost, n: num(r.pointsCost) })}</b>
          {missing ? <span className="pp-m pp-s">{t('pPoints.missing', { count: missing, n: num(missing) })}</span> : null}
        </div>
        <Bar r={r} balance={balance} label={name} />
        <PButton kind={missing || out ? 'l' : 'p'} full disabled={missing > 0 || out} onClick={onSwap}>{out ? t('pPoints.soldOut') : t('pPoints.swap')}</PButton>
      </div>
    </li>
  )
}

function CodeLine({ code }: { code: string }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const copy = () => navigator.clipboard.writeText(code).then(() => toast.success(t('share.codeCopied')), () => toast.error(t('share.failed')))
  return <button type="button" className="pt-code" aria-label={t('dash.copyCode', { code })} onClick={() => void copy()}><bdi dir="ltr">{code}</bdi><Copy size={16} strokeWidth={1.9} aria-hidden /></button>
}

function Coupon({ c }: { c: MyRewardCoupon }) {
  const { t, i18n } = useTranslation('hub')
  const label = useRewardLabel()
  const Icon = ICON[c.discountType]
  const name = c.reward ? (isArabic(i18n.language) ? c.reward.nameAr : c.reward.nameEn) : label({ type: c.discountType, value: c.discountValue, product: c.freeProduct ?? null })
  return (
    <li className="pt-ready">
      <span className="pt-pic"><Icon size={22} strokeWidth={1.7} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <b className="block truncate font-semibold">{name}</b>
        {c.expiresAt ? <span className="pp-m pp-s">{t('pPoints.until', { date: dayLabel(c.expiresAt, i18n.language) })}</span> : null}
      </span>
      <CodeLine code={c.code} />
    </li>
  )
}

function Earn({ data }: { data: MyLoyalty }) {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const own = data.rules.ownPurchasePoints
  const self = data.rules.selfUsePoints
  const rows: [LucideIcon, string, string | null][] = [
    ...(shell.tabs.challenges && !shell.suspended ? [[Trophy, t('pPoints.fromChallenges'), null] as [LucideIcon, string, null]] : []),
    ...(own > 0 ? [[ShoppingBag, t('pPoints.fromOrders'), `+${num(own)}`] as [LucideIcon, string, string]] : []),
    ...(self > 0 ? [[Ticket, t('pPoints.fromSelf'), `+${num(self)}`] as [LucideIcon, string, string]] : []),
  ]
  if (!rows.length) return null
  return (
    <Panel tour="points-earn" title={t('pPoints.earnTitle')}>
      <ul className="flex flex-col gap-3">
        {rows.map(([Icon, text, plus]) => <li key={text} className="flex items-center gap-3"><span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span><span className="flex-1">{text}</span>{plus ? <b dir="ltr" className="font-semibold text-[var(--pp-ok)]">{plus}</b> : null}</li>)}
      </ul>
      {shell.tabs.challenges && !shell.suspended ? <PLink kind="l" full className="mt-4" to={PARTNERS_CHALLENGES_PATH}>{t('pPoints.seeChallenges')}</PLink> : null}
    </Panel>
  )
}

function History({ data, nameOf }: { data: MyLoyalty; nameOf: (r: { nameAr: string; nameEn: string }) => string }) {
  const { t, i18n } = useTranslation('hub')
  const { t: tc } = useTranslation()
  return (
    <Panel tour="points-history" title={t('pPoints.historyTitle')}>
      {data.history.length === 0 ? <p className="pp-m py-6 text-center">{t('pPoints.historyEmpty')}</p> : (
        <ul className="pp-lines">
          {data.history.map((row) => (
            <li key={row._id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <span className="pp-ti">{row.points < 0 ? <Gift size={18} strokeWidth={1.8} aria-hidden /> : <Star size={18} strokeWidth={1.8} aria-hidden />}</span>
              <span className="min-w-0 flex-1">
                <b className="block truncate font-medium">{row.kind === 'redeem' && row.reward ? nameOf(row.reward) : tc(`loyalty.kinds.${row.kind}`)}</b>
                <span className="pp-m pp-s">{dayLabel(row.createdAt, i18n.language)}</span>
              </span>
              {row.status === 'confirmed' ? null : <Tag tone={row.status === 'pending' ? 'wa' : 'gr'}>{t(`pPoints.${row.status}Tag`)}</Tag>}
              <b dir="ltr" className={`font-semibold ${row.status === 'reversed' ? 'text-[var(--pp-mute)] line-through' : row.points > 0 ? 'text-[var(--pp-ok)]' : ''}`}>{row.points > 0 ? '+' : ''}{num(row.points)}</b>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
