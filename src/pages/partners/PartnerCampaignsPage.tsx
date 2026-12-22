// Campaigns: what is open for the partner (campaigns and the open PR round) and everything he entered.
import { BookOpen, CalendarClock, Check, PackageCheck, Send, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { getPartnerCampaigns, setRemind } from '../../api/partnerWork'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PDialog, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { BoostCard, ClosedCard, InviteBanner, LoadError, OpenCard, type OfferKind } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH, partnerHowPath, partnerTaskPath } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import '../../styles/partners-campaigns.css'
import { cn } from '../../lib/cn'
import type { CampaignsPayload, MyWorkRow, WorkCard } from '../../types/partnerWork'
import { dayLabel, egp, num } from '../../utils/partnerDash'
import { cardTitle, nextText, statusText, statusTone, workError, workStatusPath } from '../../utils/partnerWork'

export function PartnerCampaignsPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const [params, setParams] = useSearchParams()
  const { data, failed, reload, setData } = useLoad(getPartnerCampaigns, [], 'campaigns')
  if ((!shell.tabs.campaigns && !shell.tabs.pr) || shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const tab = params.get('tab') === 'mine' ? 'mine' : 'open'
  const go = (next: 'open' | 'mine') => setParams(next === 'mine' ? { tab: 'mine' } : {}, { replace: true })

  return (
    <DashPage title={t('dash.campaigns')} how="campaigns" sub={t('pWork.sub')}>
      {failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-10 w-64" /><div className="grid gap-3 md:grid-cols-2"><Skeleton className="h-44" /><Skeleton className="h-44" /></div><Skeleton className="h-36" /><Skeleton className="h-36" /></>
      ) : (
        <>
          <div data-pt="campaigns-tabs" className="pp-seg self-start" role="group" aria-label={t('dash.campaigns')}>
            <button type="button" aria-pressed={tab === 'open'} onClick={() => go('open')}>{t('pWork.tabOpen')} <b>{data.counts.open}</b></button>
            <button type="button" aria-pressed={tab === 'mine'} onClick={() => go('mine')}>{t('pWork.tabMine')} <b>{data.counts.mine}</b></button>
          </div>
          {tab === 'open' ? <OpenTab data={data} setData={setData} /> : <MineTab rows={data.mine} onSeeOpen={() => go('open')} />}
        </>
      )}
    </DashPage>
  )
}

function OpenTab({ data, setData }: { data: CampaignsPayload; setData: (value: CampaignsPayload) => void }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const { shell } = usePartner()
  const { share } = usePartnerShare(shell.code, shell.discount)
  const [busy, setBusy] = useState<'' | 'campaigns' | 'batch'>('')
  const [filter, setFilter] = useState<'all' | OfferKind>('all')
  const [how, setHow] = useState(false)
  const cards = data.open
  const nothing = cards.length === 0
  const counts = new Map<OfferKind, number>()
  for (const c of cards) counts.set(offerKind(c), (counts.get(offerKind(c)) ?? 0) + 1)
  const kinds = [...counts.keys()]
  const active = filter !== 'all' && counts.has(filter) ? filter : 'all'
  const shown = active === 'all' ? cards : cards.filter((c) => offerKind(c) === active)

  async function remind(card: WorkCard) {
    const kind = card.type === 'batch' ? 'batch' : 'campaigns'
    const on = !data.remind[kind]
    setBusy(kind)
    try {
      await setRemind(kind, on)
      setData({ ...data, remind: { ...data.remind, [kind]: on } })
      if (on) toast.success(t('pWork.closed.remindDone'))
    } catch (error) {
      toast.error(workError(t, error))
    } finally {
      setBusy('')
    }
  }

  return (
    <>
      {data.invites.map((card) => <InviteBanner key={card._id} card={card} />)}
      <MineNow data={data} />
      <section className="pc-sec" aria-labelledby="pc-avail">
        <div className="pc-head">
          <div className="pc-titles">
            <h2 id="pc-avail" className="pc-h">{t('pWork.availTitle')}</h2>
            <button type="button" data-pt="campaigns-how" className="pc-link" onClick={() => setHow(true)}>{t('pWork.howLink')}</button>
          </div>
          {kinds.length > 1 ? (
            <div className="pc-chips" role="group" aria-label={t('pWork.filterAria')}>
              <button type="button" className="pp-chip" aria-pressed={active === 'all'} onClick={() => setFilter('all')}>{t('pWork.filterAll')} <b className="ms-1.5">{cards.length}</b></button>
              {kinds.map((k) => <button key={k} type="button" className="pp-chip" aria-pressed={active === k} onClick={() => setFilter(k)}>{t(k === 'product' ? 'pWork.free.filter' : `pWork.kind.${k}`)} <b className="ms-1.5">{counts.get(k)}</b></button>)}
            </div>
          ) : null}
        </div>
        {nothing ? (
          <Empty art="campaign" title={t('pWork.emptyTitle')} text={t('pWork.emptyText')}>
            {shell.tabs.challenges ? <PLink kind="l" to={PARTNERS_CHALLENGES_PATH}>{t('pWork.seeChallenges')}</PLink> : null}
          </Empty>
        ) : (
          <div data-pt="campaigns-offers" className="pc-list">
            {shown.map((card) => card.kind === 'boost' ? <BoostCard key={card._id} card={card} onShare={() => void share()} /> : <OpenCard key={card._id} card={card} />)}
          </div>
        )}
        {data.closed.length ? (
          <div className="pc-quiet">
            {data.closed.map((card) => (
              <ClosedCard key={card._id} card={card} remind={data.remind[card.type === 'batch' ? 'batch' : 'campaigns']} busy={busy === (card.type === 'batch' ? 'batch' : 'campaigns')} onRemind={() => void remind(card)} />
            ))}
          </div>
        ) : null}
      </section>
      {how ? <HowDialog onClose={() => setHow(false)} /> : null}
    </>
  )
}

const offerKind = (card: Pick<WorkCard, 'type' | 'kind'>): OfferKind => (card.type === 'batch' ? 'product' : card.kind)

type StepKey = 'applied' | 'answer' | 'accepted' | 'product' | 'deliver' | 'sell' | 'paid'

/**
 * The stepper of one entry. The row has no kind, so it is read from the card it belongs to (`ref` is the card id).
 * applied/next: waiting for the answer. accepted: the product step (only with a product) until the next date is
 * "deliver", then the work step. Anything else shows the steps up to what is known (the answer).
 */
function journey(row: MyWorkRow, card: WorkCard | undefined) {
  const sales = card?.kind === 'sales' && row.type === 'campaign'
  const withProduct = row.type === 'batch' || !!row.reward.product || (card ? card.reward.bundle.length > 0 : false)
  const keys: StepKey[] = ['applied', row.status === 'accepted' || row.status === 'done' ? 'accepted' : 'answer']
  if (withProduct) keys.push('product')
  keys.push(sales ? 'sell' : 'deliver', 'paid')
  let now = 1
  if (row.status === 'accepted') {
    const work = keys.indexOf(sales ? 'sell' : 'deliver')
    now = withProduct && row.next?.kind !== 'deliver' ? keys.indexOf('product') : work
  } else if (row.status === 'done') now = keys.length - 1
  return { keys, now, sales }
}

/** What the partner joined and has not finished: where he is, and the one next step. */
function MineNow({ data }: { data: CampaignsPayload }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const rows = data.mine.filter((r) => r.status === 'applied' || r.status === 'accepted' || r.status === 'next')
  if (!rows.length) return null
  const cards = [...data.open, ...data.closed, ...data.invites]
  return (
    <section className="pc-sec" aria-labelledby="pc-now">
      <div className="pc-head">
        <h2 id="pc-now" className="pc-h">{t('pWork.nowTitle')}</h2>
        <span className="pp-m pp-s">{t('pWork.nowCount', { count: rows.length })}</span>
      </div>
      <div className="pc-journey">
        {rows.map((r) => {
          const ref = r.ref ?? r._id
          const card = cards.find((c) => c._id === ref)
          const { keys, now, sales } = journey(r, card)
          const title = r.type === 'batch' ? (r.title ? t('pWork.free.rowTitle', { title: r.title }) : t('pWork.free.short')) : cardTitle(r, lang)
          const kindLine = t(`pWork.kind.${r.type === 'batch' ? 'product' : (card?.kind ?? 'content')}`)
          const when = nextText(t, r.next, lang)
          const reward = [r.reward.cash > 0 ? egp(t, r.reward.cash) : '', r.reward.product?.name ?? ''].filter(Boolean).join(' + ')
          const deliver = r.status === 'accepted' && !sales && keys[now] === 'deliver'
          return (
            <article key={`${r.type}-${r._id}`} className="pc-jc">
              <div className="pc-jt">
                <div className="min-w-0"><b className="truncate">{title}</b><span className="pp-m pp-s">{kindLine}</span></div>
                {when ? <span className="pc-due"><CalendarClock size={13} strokeWidth={1.8} aria-hidden />{when}</span> : <Tag tone={statusTone(r.status)}>{statusText(t, r.status)}</Tag>}
              </div>
              <ol className="pc-steps" aria-label={t('pWork.stepsAria')}>
                {keys.map((k, i) => (
                  <li key={k} className="contents">
                    <span className={cn('pc-st', i < now && 'done', i === now && 'now')} aria-current={i === now ? 'step' : undefined}>
                      <i>{i < now ? <Check size={13} strokeWidth={2.6} aria-hidden /> : num(i + 1)}</i>{t(`pWork.step.${k}`)}
                    </span>
                    {i < keys.length - 1 ? <span aria-hidden className={cn('pc-ln', i < now && 'done')} /> : null}
                  </li>
                ))}
              </ol>
              <div className="pc-jf">
                <span>{t('pWork.rewardLabelNow')}: <b><bdi>{reward || '—'}</bdi></b></span>
                {deliver
                  ? <PLink to={partnerTaskPath(r.type, ref)} size="sm">{t('pWork.deliverContent')}</PLink>
                  : <PLink to={workStatusPath(r.type, ref)} kind="l" size="sm">{t('pWork.details')}</PLink>}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function HowDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('hub')
  const steps = [Send, PackageCheck, Wallet]
  const { shell } = usePartner()
  return (
    <PDialog title={t('pWork.howTitle')} onClose={onClose} footer={shell.how?.includes('campaigns') ? <PLink icon={BookOpen} full to={partnerHowPath('campaigns')} state={{ from: PARTNERS_CAMPAIGNS_PATH }}>{t('help2.more')}</PLink> : undefined}>
      <ol className="flex flex-col gap-3">
        {steps.map((Icon, i) => <li key={i} className="flex items-center gap-3"><span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span><span>{t(`pWork.how${i + 1}`)}</span></li>)}
      </ol>
    </PDialog>
  )
}

function MineTab({ rows, onSeeOpen }: { rows: MyWorkRow[]; onSeeOpen: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const navigate = useNavigate()
  if (rows.length === 0) {
    return (
      <Empty art="campaign" title={t('pWork.mineEmptyTitle')} text={t('pWork.mineEmptyText')}>
        <PButton kind="l" onClick={onSeeOpen}>{t('pWork.seeOpen')}</PButton>
      </Empty>
    )
  }
  const open = (r: MyWorkRow) => void navigate(workStatusPath(r.type, r.ref ?? r._id))
  const reward = (r: MyWorkRow) => [r.reward.cash > 0 ? egp(t, r.reward.cash) : '', r.reward.product?.name ?? ''].filter(Boolean).join(' + ')
  const title = (r: MyWorkRow) => (r.type === 'batch' ? (r.title ? t('pWork.free.rowTitle', { title: r.title }) : t('pWork.free.short')) : cardTitle(r, lang))
  return (
    <Panel flat title={t('pWork.mineTitle')}>
      <div className="hidden lg:block">
        <table className="pp-tb">
          <thead><tr><th>{t('pWork.col.campaign')}</th><th>{t('pWork.col.reward')}</th><th>{t('pWork.col.last')}</th><th>{t('pWork.col.status')}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.type}-${r._id}`} className="clickable" onClick={() => open(r)}>
                <td><button type="button" className="text-start font-semibold" onClick={(e) => { e.stopPropagation(); open(r) }}>{title(r)}</button></td>
                <td><bdi>{reward(r) || '—'}</bdi></td>
                <td className="pp-m">{nextText(t, r.next, lang) || (r.statusAt ? dayLabel(r.statusAt, lang) : '—')}</td>
                <td><Tag tone={statusTone(r.status)}>{statusText(t, r.status)}</Tag></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="pp-lines px-4 lg:hidden">
        {rows.map((r) => (
          <li key={`${r.type}-${r._id}`}>
            <button type="button" className="flex w-full items-center gap-3 py-3 text-start" onClick={() => open(r)}>
              <span className="min-w-0 flex-1">
                <b className="block truncate font-semibold">{title(r)}</b>
                <span className="pp-m pp-s block truncate">{[reward(r), nextText(t, r.next, lang)].filter(Boolean).join(' · ')}</span>
              </span>
              <Tag tone={statusTone(r.status)}>{statusText(t, r.status)}</Tag>
            </button>
          </li>
        ))}
      </ul>
      <div className="h-1.5" />
    </Panel>
  )
}
