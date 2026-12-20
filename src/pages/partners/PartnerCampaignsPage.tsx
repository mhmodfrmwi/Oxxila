// Campaigns: what is open for the partner (campaigns and the open PR round) and everything he entered.
import { ChevronLeft, Clapperboard, PackageCheck, Send, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { getPartnerCampaigns, setRemind } from '../../api/partnerWork'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { BoostCard, ClosedCard, InviteBanner, LoadError, OpenCard } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_CHALLENGES_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { usePartnerShare } from '../../hooks/usePartnerShare'
import type { CampaignsPayload, MyWorkRow, WorkCard } from '../../types/partnerWork'
import { dayLabel, egp } from '../../utils/partnerDash'
import { cardTitle, nextText, statusText, statusTone, workError, workStatusPath } from '../../utils/partnerWork'

export function PartnerCampaignsPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const [params, setParams] = useSearchParams()
  const { data, failed, reload, setData } = useLoad(getPartnerCampaigns)
  if ((!shell.tabs.campaigns && !shell.tabs.pr) || shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const tab = params.get('tab') === 'mine' ? 'mine' : 'open'
  const go = (next: 'open' | 'mine') => setParams(next === 'mine' ? { tab: 'mine' } : {}, { replace: true })

  return (
    <DashPage title={t('dash.campaigns')} sub={t('pWork.sub')}>
      {failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-10 w-64" /><div className="grid gap-3 lg:grid-cols-3 lg:gap-4"><Skeleton className="h-52" /><Skeleton className="h-52" /><Skeleton className="h-52" /></div></>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('dash.campaigns')}>
            <button type="button" className="pp-chip" aria-pressed={tab === 'open'} onClick={() => go('open')}>{t('pWork.tabOpen')} <b className="ms-1.5">{data.counts.open}</b></button>
            <button type="button" className="pp-chip" aria-pressed={tab === 'mine'} onClick={() => go('mine')}>{t('pWork.tabMine')} <b className="ms-1.5">{data.counts.mine}</b></button>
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
  const cards = data.open
  const nothing = cards.length === 0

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
      <div className="pp-side">
      <div>
      {nothing ? (
        <Empty art="campaign" title={t('pWork.emptyTitle')} text={t('pWork.emptyText')}>
          {shell.tabs.challenges ? <PLink kind="l" to={PARTNERS_CHALLENGES_PATH}>{t('pWork.seeChallenges')}</PLink> : null}
        </Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:gap-4">
          {cards.map((card, i) => {
            // An odd last card takes the whole row.
            const alone = cards.length % 2 === 1 && i === cards.length - 1
            return (
              <div key={card._id} className={alone ? 'sm:col-span-2' : undefined}>
                {card.kind === 'boost' ? <BoostCard card={card} onShare={() => void share()} /> : <OpenCard card={card} wide={alone} />}
              </div>
            )
          })}
        </div>
      )}
      {data.closed.length ? (
        <div className="flex flex-col gap-3">
          {data.closed.map((card) => (
            <ClosedCard key={card._id} card={card} remind={data.remind[card.type === 'batch' ? 'batch' : 'campaigns']} busy={busy === (card.type === 'batch' ? 'batch' : 'campaigns')} onRemind={() => void remind(card)} />
          ))}
        </div>
      ) : null}
      </div>
      <aside><MineNow rows={data.mine} /><HowItWorks /></aside>
      </div>
    </>
  )
}

/** What the partner already joined and has not finished: the next date, one click away. */
function MineNow({ rows }: { rows: MyWorkRow[] }) {
  const { t, i18n } = useTranslation('hub')
  const live = rows.filter((r) => r.status === 'applied' || r.status === 'accepted' || r.status === 'next').slice(0, 3)
  if (!live.length) return null
  return (
    <Panel title={t('pWork.mineNow')}>
      <ul className="pp-lines">
        {live.map((r) => (
          <li key={`${r.type}-${r._id}`}>
            <Link to={workStatusPath(r.type, r.ref ?? r._id)} className="pp-plain flex items-center gap-3 py-2.5 no-underline">
              <span className={`pp-ti ${r.status === 'accepted' ? 't-ok' : 't-wa'}`}><Clapperboard size={18} strokeWidth={1.8} aria-hidden /></span>
              <span className="min-w-0 flex-1"><b className="block truncate font-semibold">{r.type === 'batch' ? t('pWork.batch.titleShort') : cardTitle(r, i18n.language)}</b><span className="pp-m pp-s">{nextText(t, r.next, i18n.language) || statusText(t, r.status)}</span></span>
              <ChevronLeft size={16} aria-hidden className="pp-m flex-none ltr:-scale-x-100" />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function HowItWorks() {
  const { t } = useTranslation('hub')
  const steps = [[Send, 't-v'], [PackageCheck, 't-wa'], [Wallet, 't-ok']] as const
  return (
    <Panel title={t('pWork.howTitle')}>
      <ol className="flex flex-col gap-3">
        {steps.map(([Icon, tone], i) => <li key={tone} className={`${tone} flex items-center gap-3`}><span className="pp-ti"><Icon size={18} strokeWidth={1.8} aria-hidden /></span><span>{t(`pWork.how${i + 1}`)}</span></li>)}
      </ol>
    </Panel>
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
  const title = (r: MyWorkRow) => (r.type === 'batch' ? t('pWork.batch.titleShort') : cardTitle(r, lang))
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
