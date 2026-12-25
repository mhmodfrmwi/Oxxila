// One campaign (or the open PR round) in full, with the way to apply.
import { Lock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { applyCampaign, getWorkBatch, getWorkCampaign, setRemind } from '../../api/partnerWork'
import { AccountsDialog } from '../../components/partners/setup/Accounts'
import { AddressDialog } from '../../components/partners/AddressDialog'
import { DashPage } from '../../components/partners/DashShell'
import { Hint } from '../../components/partners/help/Hint'
import { usePartner } from '../../components/partners/partnerContext'
import { Banner, Empty, PButton, PDialog, PLink, Skeleton, Tag } from '../../components/partners/ui'
import { useLoad } from '../../components/partners/useLoad'
import { AddressBox, Bullets, Facts, LoadError, ProductPicker, Section, WorkTop } from '../../components/partners/workParts'
import { PARTNERS_APP_PATH, PARTNERS_CAMPAIGNS_PATH } from '../../config/routes'
import { useToast } from '../../context/ToastContext'
import { ApiError } from '../../lib/api'
import type { PrAddressInfo, WorkDetail, WorkType } from '../../types/partnerWork'
import { dayLabel } from '../../utils/partnerDash'
import {
  cardDesc, cardTitle, contentLine, daysChip, hasBundle, isGone, lines, MY_WORK_PATH, rewardLine, salesLine, workApplyPath, workError, workInvitePath, workStatusPath, workTitle,
} from '../../utils/partnerWork'

export function PartnerWorkPage({ type }: { type: WorkType }) {
  const { t, i18n } = useTranslation('hub')
  const { shell } = usePartner()
  const { id = '' } = useParams()
  const { data, failed, error, reload } = useLoad(() => (type === 'batch' ? getWorkBatch(id) : getWorkCampaign(id)), [type, id])
  if (shell.suspended) return <Navigate to={PARTNERS_APP_PATH} replace />
  // Already in: the page of his entry is the one to see.
  if (data?.mine && data.mine.status !== 'invited') return <Navigate to={workStatusPath(type, id)} replace />
  const gone = failed && !data && isGone(error)
  const title = data ? workTitle(t, data, i18n.language) : t('dash.campaigns')
  return (
    <DashPage title={title} how="campaigns" back={PARTNERS_CAMPAIGNS_PATH}>
      {gone ? (
        <Empty icon={Lock} title={t('pWork.goneTitle')} text={t('pWork.goneText')}>
          <PLink kind="l" to={PARTNERS_CAMPAIGNS_PATH}>{t('pWork.seeOpen')}</PLink>
        </Empty>
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data ? (
        <><Skeleton className="h-44" /><Skeleton className="h-52" /></>
      ) : data.state === 'closed' && !data.mine ? (
        <ClosedScreen d={data} />
      ) : type === 'batch' ? (
        <BatchBody d={data} />
      ) : (
        <CampaignBody d={data} />
      )}
    </DashPage>
  )
}

function InviteNote({ d }: { d: WorkDetail }) {
  const { t, i18n } = useTranslation('hub')
  const invite = d.invite ?? d.mine?.invite
  if (d.mine?.status !== 'invited' && !d.invite) return null
  return (
    <Banner tone="v" icon={Lock} title={t('pWork.invite.have')} actions={<PLink kind="w" to={workInvitePath(d.type, d._id)}>{t('pWork.invite.see')}</PLink>}>
      {invite ? t('pWork.invite.reserved', { date: dayLabel(invite.reservedUntil, i18n.language) }) : null}
    </Banner>
  )
}

function CampaignBody({ d }: { d: WorkDetail }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const [dialog, setDialog] = useState(false)
  const chip = daysChip(t, d.daysLeft)
  const dos = lines(d.dos, lang)
  const donts = lines(d.donts, lang)
  const reward = rewardLine(t, d)
  const goal = (lang.startsWith('ar') ? d.goalAr : d.goalEn) || d.goal
  const content = contentLine(t, d)
  const sales = salesLine(t, d)
  const open = d.state === 'open'
  const days = d.deliverDays ?? d.content?.deliverDays ?? null
  const facts = [
    d.places ? { label: t('pWork.f.places'), value: t('pWork.places', { count: d.places }) } : null,
    d.applyUntil ? { label: t('pWork.f.apply'), value: t('pWork.until', { date: dayLabel(d.applyUntil, lang) }) } : null,
    d.resultAt ? { label: t('pWork.f.result'), value: dayLabel(d.resultAt, lang) } : null,
    d.shipAt && d.reward.bundle.length ? { label: t('pWork.f.ship'), value: dayLabel(d.shipAt, lang) } : null,
    days && d.kind === 'content' ? { label: t('pWork.f.deliver'), value: t('pWork.fromReceipt', { days }) } : null,
  ].filter((x): x is { label: string; value: string } => Boolean(x))
  return (
    <>
      <InviteNote d={d} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4">
        <section className="pp-cc h-fit">
          <WorkTop card={d} big>{chip ? <Tag tone="wa">{chip}</Tag> : null}</WorkTop>
          <div className="flex flex-col gap-5 p-4 lg:p-5">
          <div>
            <h2 className="pp-h2 !text-[20px]">{cardTitle(d, lang)}</h2>
            <p className="mt-1.5 max-w-[620px] whitespace-pre-line">{cardDesc(d, lang)}</p>
          </div>
          <Section title={t('pWork.need')}>
            <Facts rows={[
              goal ? { label: t('pWork.goal'), value: goal } : null,
              content ? { label: t('pWork.content'), value: content } : null,
              sales ? { label: t('pWork.target'), value: sales } : null,
              d.kind === 'content' && d.content?.tag ? { label: t('pWork.mustHave'), value: t('pWork.mustHaveValue', { tag: d.content.tag }) } : null,
            ].filter((x): x is { label: string; value: string } => Boolean(x))} />
          </Section>
          {dos.length ? <Section title={t('pWork.dos')}><Bullets items={dos} tone="yes" /></Section> : null}
          {donts.length ? <Section title={t('pWork.donts')}><Bullets items={donts} tone="no" /></Section> : null}
          {d.exampleUrl ? <a href={d.exampleUrl} target="_blank" rel="noopener noreferrer" className="pp-uline">{t('pWork.example')}</a> : null}
          </div>
        </section>
        <div className="flex flex-col gap-3 lg:gap-4">
          <section className="pp-card flex flex-col gap-3">
            <span className="ph-line"><h2 className="pp-h2">{t('pWork.reward')}</h2><Hint topic="campaigns" step="after" about={t('pWork.reward')} /></span>
            {reward ? <div className="text-[22px] font-semibold text-[var(--pp-ok)]"><bdi>{reward}</bdi></div> : null}
            {d.reward.cash > 0 ? <p className="pp-m pp-s">{t('pWork.cashNote')}</p> : null}
            <Facts rows={facts} />
            {open ? (
              <>
                <PButton full onClick={() => setDialog(true)}>{t('pWork.apply')}</PButton>
                {d.resultAt ? <p className="pp-m pp-s">{t('pWork.applyNote', { date: dayLabel(d.resultAt, lang) })}</p> : null}
              </>
            ) : null}
          </section>
        </div>
      </div>
      {dialog ? <ApplyDialog d={d} onClose={() => setDialog(false)} /> : null}
    </>
  )
}

function ApplyDialog({ d, onClose }: { d: WorkDetail; onClose: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const toast = useToast()
  const navigate = useNavigate()
  const { shell } = usePartner()
  const [address, setAddress] = useState<PrAddressInfo>(d.address)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const bundle = hasBundle(d)

  async function send() {
    setBusy(true)
    setProblem('')
    try {
      await applyCampaign(d._id, {})
      toast.success(t('pWork.applied'))
      void navigate(MY_WORK_PATH)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'ALREADY_IN') return void navigate(workStatusPath('campaign', d._id), { replace: true })
      setProblem(workError(t, error))
      setBusy(false)
    }
  }

  if (shell.social.missing?.length) return <AccountsDialog onClose={onClose} onDone={() => undefined} />
  if (editing) return <AddressDialog onClose={() => setEditing(false)} onSaved={(info) => { setAddress(info); setEditing(false) }} />
  return (
    <PDialog
      title={t('pWork.confirmTitle', { title: cardTitle(d, lang) })}
      lead={d.resultAt ? t('pWork.confirmLead', { date: dayLabel(d.resultAt, lang) }) : undefined}
      onClose={onClose}
      footer={<><PButton loading={busy} onClick={() => void send()}>{t('pWork.send')}</PButton><PButton kind="l" onClick={onClose}>{t('pWork.back')}</PButton></>}
    >
      <div className="flex flex-col gap-3.5">
        {bundle ? <AddressBox info={address} onChange={() => setEditing(true)} /> : null}
        {d.kind === 'content' && (d.deliverDays ?? d.content?.deliverDays) ? <p className="pp-m pp-s">{t('pWork.confirmNote', { days: d.deliverDays ?? d.content?.deliverDays })}</p> : null}
        {problem ? <p role="alert" className="pp-alert">{problem}</p> : null}
      </div>
    </PDialog>
  )
}

function BatchBody({ d }: { d: WorkDetail }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const chip = daysChip(t, d.daysLeft)
  const ideas = lines(d.ideas, lang)
  const products = d.products.filter((p) => p.available)
  const open = d.state === 'open'
  const days = d.deliverDays ?? d.content?.deliverDays ?? null
  const facts = [
    d.places ? { label: t('pWork.f.places'), value: t('pWork.places', { count: d.places }) } : null,
    d.applyUntil ? { label: t('pWork.f.apply'), value: t('pWork.until', { date: dayLabel(d.applyUntil, lang) }) } : null,
    d.resultAt ? { label: t('pWork.f.answer'), value: dayLabel(d.resultAt, lang) } : null,
    d.shipAt ? { label: t('pWork.f.ship'), value: t('pWork.shipFree', { date: dayLabel(d.shipAt, lang) }) } : null,
    days ? { label: t('pWork.f.deliver'), value: t('pWork.fromReceipt', { days }) } : null,
  ].filter((x): x is { label: string; value: string } => Boolean(x))
  return (
    <>
      <InviteNote d={d} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.6fr_1fr] lg:gap-4">
        <section className="pp-cc h-fit">
          <WorkTop card={d} big>{chip ? <Tag tone="wa">{chip}</Tag> : null}</WorkTop>
          <div className="flex flex-col gap-5 p-4 lg:p-5">
          <div>
            <h2 className="pp-h2 !text-[20px]">{t('pWork.batch.pageTitle')}</h2>
            <p className="mt-1.5 max-w-[620px]">{t('pWork.batch.pageText')}</p>
          </div>
          <Section title={t('pWork.batch.pickProduct')}>
            {products.length ? <ProductPicker products={products} value="" label={t('pWork.batch.pickProduct')} /> : <p className="pp-m">{t('pWork.batch.noProducts')}</p>}
          </Section>
          {ideas.length ? <Section title={t('pWork.batch.looking')}><Bullets items={ideas} tone="yes" /></Section> : null}
          <Section title={t('pWork.batch.exampleTitle')}>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="pp-ex good"><b>{t('pWork.batch.strong')}</b><p>{t('pWork.batch.strongText')}</p></div>
              <div className="pp-ex"><b>{t('pWork.batch.weak')}</b><p>{t('pWork.batch.weakText')}</p></div>
            </div>
          </Section>
          </div>
        </section>
        <section className="pp-card flex h-fit flex-col gap-3">
          <h2 className="pp-h2">{t('pWork.reward')}</h2>
          <div className="text-[22px] font-semibold text-[var(--pp-ok)]"><bdi>{rewardLine(t, d)}</bdi></div>
          <p className="pp-m pp-s">{t('pWork.batch.priority')}</p>
          <Facts rows={facts} />
          {open ? (
            <>
              <PLink to={workApplyPath(d._id)} full>{t('pWork.batch.apply')}</PLink>
              <p className="pp-m pp-s">{t('pWork.batch.applyNote')}</p>
            </>
          ) : null}
        </section>
      </div>
    </>
  )
}

/** The application closed and the partner never applied. */
function ClosedScreen({ d }: { d: WorkDetail }) {
  const { t, i18n } = useTranslation('hub')
  const toast = useToast()
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  async function remind() {
    setBusy(true)
    try {
      await setRemind(d.type === 'batch' ? 'batch' : 'campaigns', true)
      setOn(true)
      toast.success(t('pWork.closed.remindDone'))
    } catch (error) {
      toast.error(workError(t, error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Empty icon={Lock} title={t('pWork.closed.title', { title: workTitle(t, d, i18n.language) })} text={t('pWork.closed.text')}>
      <div className="flex flex-wrap justify-center gap-2">
        <PButton disabled={on} loading={busy} onClick={() => void remind()}>{t(on ? 'pWork.closed.reminded' : d.type === 'batch' ? 'pWork.closed.remindBatch' : 'pWork.closed.remind')}</PButton>
        <PLink kind="l" to={PARTNERS_CAMPAIGNS_PATH}>{t('pWork.seeOpen')}</PLink>
      </div>
    </Empty>
  )
}
