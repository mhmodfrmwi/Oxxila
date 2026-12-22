// منتجاتي: gifts waiting for an address, what is on the way and what arrived.
import { ChevronLeft, Gift } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate } from 'react-router-dom'
import { getMyProducts } from '../../api/partnerWork'
import { Panel } from '../../components/partners/dashParts'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { ItemsLine, LoadError } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH, PARTNERS_CHALLENGES_PATH, PARTNERS_DELIVERIES_PATH, partnerTaskPath } from '../../config/routes'
import type { ProductRow } from '../../types/partnerWork'
import { dayLabel } from '../../utils/partnerDash'
import { giftPath, trackPath } from '../../utils/partnerWork'

export function PartnerProductsPage() {
  const { t } = useTranslation('hub')
  const { shell } = usePartner()
  const { data, failed, reload } = useLoad(getMyProducts, [], 'products')
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const empty = data && data.waiting.length + data.onWay.length + data.received.length === 0
  return (
    <DashPage title={t('dash.products')} how="products" sub={t('pWork.prod.sub')}>
      {failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-28" /><Skeleton className="h-40" /></>
      ) : empty ? (
        <Empty art="box" title={t('pWork.prod.emptyTitle')} text={t('pWork.prod.emptyText')}>
          {shell.tabs.campaigns || shell.tabs.pr ? <PLink kind="l" to={PARTNERS_CAMPAIGNS_PATH}>{t('pWork.prod.emptyAction')}</PLink> : null}
        </Empty>
      ) : (
        <>
          {data.waiting.map((g) => (
            <section key={g._id} data-pt="products-waiting" className="pp-strip flex flex-wrap items-center gap-4 !py-3">
              <span className="pp-ti !bg-[var(--pp-card)]"><Gift size={20} strokeWidth={1.7} aria-hidden /></span>
              <div className="min-w-[180px] flex-1">
                <div className="pp-m pp-s">{t('pWork.prod.giftLabel')}</div>
                <ItemsLine items={g.items} />
                {g.message ? <p className="pp-m mt-1">«{g.message}»</p> : null}
              </div>
              <PLink to={giftPath(g._id)}>{t('pWork.prod.confirmAddress')}</PLink>
            </section>
          ))}
          <div className={shell.tabs.challenges ? 'pp-side' : undefined}>
          <div data-pt={data.onWay.length + data.received.length ? 'products-list' : undefined} className="flex flex-col gap-3 lg:gap-4">
          {data.onWay.length ? <Group title={t('pWork.prod.onWay')} rows={data.onWay} /> : null}
          {data.received.length ? <Group title={t('pWork.prod.received')} rows={data.received} /> : null}
          </div>
          {shell.tabs.challenges ? (
            <aside><section className="pp-card flex flex-col gap-2">
              <div className="mb-1"><b className="block font-semibold">{t('pWork.prod.moreTitle')}</b><span className="pp-m">{t('pWork.prod.moreText')}</span></div>
              <PLink kind="l" to={PARTNERS_CHALLENGES_PATH}>{t('dash.challenges')}</PLink>
            </section></aside>
          ) : null}
          </div>
        </>
      )}
    </DashPage>
  )
}

function Group({ title, rows }: { title: string; rows: ProductRow[] }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const source = (r: ProductRow) =>
    r.source.kind === 'gift' ? t('pWork.prod.fromGift') : r.source.kind === 'batch' ? (r.source.title ? t('pWork.prod.fromIdeaTitle', { title: r.source.title }) : t('pWork.prod.fromIdea')) : t('pWork.prod.fromCampaign', { title: r.source.title })
  const when = (r: ProductRow) =>
    r.status === 'delivered' ? (r.receivedAt ? t('pWork.prod.arrived', { date: dayLabel(r.receivedAt, lang) }) : '')
      : r.status === 'shipped' ? (r.expectedAt ? t('pWork.prod.expected', { date: dayLabel(r.expectedAt, lang) }) : t('pWork.prod.shippedOn', { date: dayLabel(r.shipAt, lang) }))
        : r.shipAt ? t('pWork.prod.shipsOn', { date: dayLabel(r.shipAt, lang) }) : ''
  return (
    <Panel flat title={title}>
      <ul className="pp-lines px-4 lg:px-5">
        {rows.map((r) => (
          <li key={r._id}>
            <Link to={trackPath(r._id)} className="pp-plain flex w-full items-center gap-3 py-3 no-underline">
              <ItemsLine items={r.items} />
              <span className="pp-m pp-s hidden min-w-0 flex-1 truncate sm:block">{[source(r), when(r)].filter(Boolean).join(' · ')}</span>
              <span className="ms-auto flex flex-none items-center gap-2">
                <Tag tone={r.status === 'delivered' ? 'ok' : r.status === 'shipped' ? 'wa' : undefined}>{t(`pWork.prod.state.${r.status}`)}</Tag>
                <ChevronLeft size={16} aria-hidden className="pp-m ltr:-scale-x-100" />
              </span>
            </Link>
            <p className="pp-m pp-s -mt-1 pb-3 sm:hidden">{[source(r), when(r)].filter(Boolean).join(' · ')}</p>
            {r.contentState && r.source.kind !== 'gift' ? (
              <p className="pp-s -mt-1 pb-3">
                <Link to={r.source.item ? partnerTaskPath(r.source.kind, r.source.item) : PARTNERS_DELIVERIES_PATH} className="pp-uline">{t('deliv.prodLink', { state: t(`deliv.state.${r.contentState}`) })}</Link>
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="h-1.5" />
    </Panel>
  )
}
