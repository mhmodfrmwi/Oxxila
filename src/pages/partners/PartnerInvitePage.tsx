// "دعوة ليك": an invited partner is in as soon as he accepts (no review).
import { CalendarClock, Lock, Zap } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { answerBatchInvite, answerCampaignInvite, getWorkBatch, getWorkCampaign } from '../../api/partnerWork'
import { AddressDialog } from '../../components/partners/AddressDialog'
import { DashPage } from '../../components/partners/DashShell'
import { usePartner } from '../../components/partners/partnerContext'
import { Empty, PButton, PDialog, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { AddressBox, Consent, Facts, LoadError, ProductPicker, Section } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { useNow } from '../../hooks/useNow'
import { ApiError } from '../../lib/api'
import type { PrAddressInfo, WorkDetail, WorkType } from '../../types/partnerWork'
import { dayLabel } from '../../utils/partnerDash'
import { cardTitle, contentLine, hasBundle, isGone, rewardLine, workError, workPath, workStatusPath, workTitle } from '../../utils/partnerWork'

export function PartnerInvitePage({ type }: { type: WorkType }) {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { id = '' } = useParams()
  const { data, failed, error, reload } = useLoad(() => (type === 'batch' ? getWorkBatch(id) : getWorkCampaign(id)), [type, id])
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  const gone = failed && !data && isGone(error)
  const invite = data?.invite ?? data?.mine?.invite ?? null
  // Already answered: the page of his entry is the one to see.
  if (data?.mine && data.mine.status !== 'invited') return <Navigate to={workStatusPath(type, id)} replace />
  return (
    <DashPage title={t('pWork.invite.title')} how="campaigns" sub={data ? workTitle(t, data, i18n.language) : undefined} back={PARTNERS_CAMPAIGNS_PATH}>
      {gone || (data && !invite) ? (
        <Empty icon={Lock} title={t('pWork.invite.goneTitle')} text={t('pWork.invite.goneText')}>
          <PLink kind="l" to={PARTNERS_CAMPAIGNS_PATH}>{t('pWork.seeOpen')}</PLink>
        </Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-40" /><Skeleton className="h-52" /></>
      ) : (
        <Body d={data} type={type} reservedUntil={invite!.reservedUntil} message={invite!.message} />
      )}
    </DashPage>
  )
}

function Body({ d, type, reservedUntil, message }: { d: WorkDetail; type: WorkType; reservedUntil: string; message: string }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const toast = useToast()
  const navigate = useNavigate()
  const now = useNow()
  const batch = type === 'batch'
  const products = d.products.filter((p) => p.available)
  const [product, setProduct] = useState('')
  const [consent, setConsent] = useState(true)
  const [address, setAddress] = useState<PrAddressInfo>(d.address)
  const [editing, setEditing] = useState(false)
  const [declining, setDeclining] = useState(false)
  const [busy, setBusy] = useState<'' | 'yes' | 'no'>('')
  const [problem, setProblem] = useState('')
  const expired = new Date(reservedUntil).getTime() < now
  const days = d.deliverDays ?? d.content?.deliverDays ?? null
  const content = batch ? t('pWork.invite.formats') : contentLine(t, d)

  async function answer(accept: boolean) {
    setProblem('')
    if (accept && batch && !product) return setProblem(t('pWork.idea.errProduct'))
    if (accept && !consent) return setProblem(t('pWork.consentNeeded'))
    setBusy(accept ? 'yes' : 'no')
    try {
      const input = accept ? { accept, adsConsent: true as const, ...(batch ? { product } : {}) } : { accept }
      await (batch ? answerBatchInvite : answerCampaignInvite)(d._id, input)
      toast.success(t(accept ? 'pWork.invite.accepted' : 'pWork.invite.declined'))
      void navigate(accept ? workStatusPath(type, d._id) : PARTNERS_CAMPAIGNS_PATH, { replace: true })
    } catch (error) {
      setProblem(workError(t, error))
      setDeclining(false)
      setBusy('')
      if (error instanceof ApiError && error.code === 'INVITE_EXPIRED') void navigate(PARTNERS_CAMPAIGNS_PATH, { replace: true })
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4">
        <section className="pp-card flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <Tag tone={expired ? 'no' : 'wa'}><CalendarClock size={13} strokeWidth={1.8} aria-hidden />{expired ? t('pWork.invite.expired') : t('pWork.invite.reserved', { date: dayLabel(reservedUntil, lang) })}</Tag>
          </div>
          <div>
            <h2 className="pp-h2 !text-[20px]">{batch ? t('pWork.invite.batchTitle') : cardTitle(d, lang)}</h2>
            {message ? <blockquote className="pp-qt mt-2.5">«{message}»<span className="pp-m pp-s block">{t('pWork.invite.team')}</span></blockquote> : null}
          </div>
          {batch ? (
            <Section title={t('pWork.invite.products')}>
              {products.length ? <ProductPicker products={products} value={product} onChange={setProduct} label={t('pWork.invite.products')} /> : <p className="pp-m">{t('pWork.batch.noProducts')}</p>}
            </Section>
          ) : (
            <p className="whitespace-pre-line">{d.desc}</p>
          )}
          <div className="pp-bn v !items-start"><Zap size={20} strokeWidth={1.7} aria-hidden className="pp-bn-i mt-0.5" /><div><b className="block font-semibold">{t('pWork.invite.inTitle')}</b><span className="text-[var(--pp-body)]">{t('pWork.invite.inText')}</span></div></div>
        </section>
        <section className="pp-card flex h-fit flex-col gap-3">
          <Facts rows={[
            { label: t('pWork.invite.get'), value: rewardLine(t, d) },
            content ? { label: t('pWork.need'), value: content } : null,
            d.shipAt && hasBundle(d) ? { label: t('pWork.f.ship'), value: t('pWork.shipFree', { date: dayLabel(d.shipAt, lang) }) } : null,
            days ? { label: t('pWork.f.deliver'), value: t('pWork.fromReceipt', { days }) } : null,
          ].filter((x): x is { label: string; value: string } => Boolean(x))} />
          {hasBundle(d) ? <AddressBox info={address} onChange={() => setEditing(true)} /> : null}
          <Consent checked={consent} onChange={setConsent} />
          {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
          {expired ? <p role="alert" className="pp-alert">{t('pWork.err.INVITE_EXPIRED')}</p> : (
            <>
              <PButton full loading={busy === 'yes'} disabled={busy === 'no'} onClick={() => void answer(true)}>{t(batch ? 'pWork.invite.acceptPick' : 'pWork.invite.accept')}</PButton>
              <PLink kind="l" full to={workPath(type, d._id)}>{t('pWork.invite.full')}</PLink>
              <PButton kind="g" full disabled={busy === 'yes'} onClick={() => setDeclining(true)}>{t('pWork.invite.decline')}</PButton>
            </>
          )}
        </section>
      </div>
      {editing ? <AddressDialog onClose={() => setEditing(false)} onSaved={(info) => { setAddress(info); setEditing(false) }} /> : null}
      {declining ? (
        <PDialog
          title={t('pWork.invite.declineTitle')}
          lead={t('pWork.invite.declineText')}
          onClose={() => setDeclining(false)}
          footer={<><PButton loading={busy === 'no'} onClick={() => void answer(false)}>{t('pWork.invite.declineYes')}</PButton><PButton kind="l" onClick={() => setDeclining(false)}>{t('pWork.back')}</PButton></>}
        />
      ) : null}
    </>
  )
}
