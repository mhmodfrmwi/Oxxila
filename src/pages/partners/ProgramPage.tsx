import { ArrowUpLeft, Send, Ticket as TicketIcon, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { StorePage } from '../../components/partners/StorePage'
import { Photo, PLink, Ticket } from '../../components/partners/ui'
import { PARTNERS_APP_PATH, PARTNERS_APPLY_PATH, PARTNERS_LOGIN_PATH } from '../../config/routes'
import { usePartnerHub } from '../../hooks/usePartnerHub'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import type { PartnerTier } from '../../types/partnerHub'

const AVERAGE_ORDER = 450
const num = (n: number) => Math.round(n).toLocaleString('en-US')

const STEPS = [
  { id: 'apply', icon: Send },
  { id: 'code', icon: TicketIcon },
  { id: 'earn', icon: Wallet },
] as const
const WAYS = [
  { id: 'commission', photo: 'foam', position: '50% 30%' },
  { id: 'campaigns', photo: 'box', position: '50% 60%' },
  { id: 'challenges', photo: 'cleanser', position: '50% 30%' },
] as const

/** Each slice of the month's sales at the rate of its level. */
function estimate(sales: number, tiers: PartnerTier[]) {
  return tiers.reduce((sum, tier, i) => {
    const from = i === 0 ? 0 : tier.minMonthlySales
    const to = tiers[i + 1]?.minMonthlySales ?? Infinity
    return sum + (Math.max(0, Math.min(sales, to) - from) * tier.commissionRate) / 100
  }, 0)
}

export function ProgramPage() {
  const { t } = useTranslation('hub')
  const { program, failed } = usePartnerProgram()
  const { hub } = usePartnerHub()

  const tiers = program?.tiers ?? []
  const rate = tiers[0]?.commissionRate ?? 20
  const max = tiers.at(-1)?.commissionRate ?? rate
  const closed = program ? !program.applicationsOpen : failed
  const isPartner = Boolean(hub?.isPartner)
  const canApply = !closed && !isPartner
  const values = { days: program?.reviewDays ?? 3, min: num(program?.minWithdrawal ?? 500), rate, max }

  return (
    <StorePage>
      <section className="pp-wrap flex flex-col gap-7 pt-3 pb-10 lg:flex-row lg:items-center lg:gap-[72px] lg:pt-8 lg:pb-[90px]">
        <div className="flex flex-col items-start gap-5 lg:flex-1">
          <h1 className="text-[37px] leading-[1.25] font-medium lg:text-[clamp(40px,3.5vw,56px)]">
            {t('program.title1')}
            <br />
            {t('program.title2')}
          </h1>
          <p className="pp-m max-w-[470px] text-[16.5px] lg:text-[19px]">{t('program.lead')}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3">
            {isPartner ? (
              <PLink to={PARTNERS_APP_PATH} size="lg">{t('program.openDashboard')}</PLink>
            ) : (
              <>
                {canApply ? (
                  <PLink to={PARTNERS_APPLY_PATH} size="lg">{t('band.apply')}</PLink>
                ) : (
                  <p className="pp-strong basis-full">{t('program.closed')}</p>
                )}
                <Link to={PARTNERS_LOGIN_PATH} className="pp-strong">{t('program.haveAccount')}</Link>
              </>
            )}
          </div>
        </div>
        <div className="relative h-[380px] lg:h-[560px] lg:flex-1">
          <Photo name="serum" alt={t('program.photoAlt')} className="!absolute inset-0 !rounded-[38px] lg:!rounded-[52px]">
            {canApply ? (
              <span className="pp-notch">
                <Link to={PARTNERS_APPLY_PATH} className="pp-fab pp-plain" aria-label={t('band.apply')}>
                  <ArrowUpLeft size={24} aria-hidden />
                </Link>
              </span>
            ) : null}
          </Photo>
          <div className="absolute start-3.5 bottom-[22px] w-[230px] lg:-start-10 lg:bottom-[54px] lg:w-[290px]">
            <Ticket code={`SARA${program?.discount.value ?? 10}`} size="s">
              <span className="pp-m">{t('program.newOrder')}</span>
              <b className="pp-okc pp-strong">{t('money', { amount: `+${num((AVERAGE_ORDER * rate) / 100)}` })}</b>
            </Ticket>
          </div>
        </div>
      </section>

      <section className="pp-wrap rounded-[36px] bg-[var(--pp-card)] py-11 lg:rounded-[56px] lg:py-[84px]">
        <h2 className="pp-h2 mb-6 lg:mb-11">{t('program.stepsTitle')}</h2>
        <ol className="grid gap-7 lg:grid-cols-3 lg:gap-12">
          {STEPS.map(({ id, icon: Icon }, i) => (
            <li key={id} className="flex gap-4 lg:flex-col">
              <span className="pp-ic big max-lg:!size-[54px] max-lg:!rounded-[20px]">
                <Icon size={28} strokeWidth={1.5} aria-hidden />
              </span>
              <div>
                <h3 className="pp-h3 lg:!text-[22px]">
                  <span className="pp-n">{i + 1}.</span> {t(`program.steps.${id}.title`)}
                </h3>
                <p className="pp-m mt-1 max-w-[320px]">{t(`program.steps.${id}.text`, values)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="pp-wrap py-11 lg:py-[90px]">
        <h2 className="pp-h2 mb-6 lg:mb-10">{t('program.waysTitle')}</h2>
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr_1fr]">
          {WAYS.map(({ id, photo, position }) => (
            <article key={id}>
              <Photo name={photo} position={position} className="h-[220px] lg:h-[340px]" />
              <h3 className="mt-4 text-[21px] font-semibold">{t(`program.ways.${id}.title`)}</h3>
              <p className="pp-m max-w-[380px]">
                {id === 'commission' && max > rate
                  ? t('program.ways.commission.textUpTo', values)
                  : t(`program.ways.${id}.text`, values)}
              </p>
            </article>
          ))}
        </div>
      </section>

      <Calculator
        tiers={tiers.length ? tiers : [{ key: 'basic', nameAr: '', nameEn: '', minMonthlySales: 0, commissionRate: rate }]}
      />

      <section className="pp-wrap grid gap-2 py-11 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-[90px]">
        <h2 className="pp-h2">{t('program.faqTitle')}</h2>
        <div className="pp-lines">
          {(['followers', 'payout', 'when'] as const).map((id) => (
            <div key={id} className="py-[22px]">
              <h3 className="pp-h3">{t(`program.faq.${id}.q`)}</h3>
              <p className="pp-m mt-1">{t(`program.faq.${id}.a`)}</p>
            </div>
          ))}
        </div>
      </section>
    </StorePage>
  )
}

function Calculator({ tiers }: { tiers: PartnerTier[] }) {
  const { t } = useTranslation('hub')
  const [orders, setOrders] = useState(20)
  const sales = orders * AVERAGE_ORDER
  return (
    <section className="pp-wrap">
      <div className="flex flex-col gap-6 rounded-[34px] bg-[var(--pp-soft)] px-[22px] py-8 lg:flex-row lg:items-center lg:gap-16 lg:rounded-[48px] lg:p-16">
        <div className="flex flex-col gap-5 lg:flex-[1.2]">
          <h2 className="pp-h2 lg:!text-[34px]">{t('program.calc.title')}</h2>
          <label className="flex flex-col gap-3.5">
            <span className="flex items-center justify-between">
              <span>{t('program.calc.orders')}</span>
              <b className="pp-n text-2xl">{orders}</b>
            </span>
            <input
              type="range"
              min={2}
              max={100}
              value={orders}
              onChange={(event) => setOrders(Number(event.target.value))}
              className="h-7 w-full accent-[#6c55f2]"
            />
          </label>
          <p className="pp-m pp-s">
            {t(tiers.length > 1 ? 'program.calc.noteTiers' : 'program.calc.note', { avg: AVERAGE_ORDER })}
          </p>
        </div>
        <div className="pp-card lg:flex-1 lg:!p-9" aria-live="polite">
          <div className="pp-m">{t('program.calc.result')}</div>
          <div className="text-[46px] leading-[1.2] font-medium text-[var(--pp-link)] lg:text-[60px]">
            {t('money', { amount: num(estimate(sales, tiers)) })}
          </div>
          <div className="pp-m">{t('program.calc.from', { sales: num(sales) })}</div>
        </div>
      </div>
    </section>
  )
}
