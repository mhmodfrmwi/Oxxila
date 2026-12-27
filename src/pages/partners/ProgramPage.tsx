import { Send, Ticket as TicketIcon, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ProgramHero } from '../../components/partners/ProgramHero'
import { StorePage } from '../../components/partners/StorePage'
import { Photo } from '../../components/partners/ui'
import { usePartnerHub } from '../../hooks/usePartnerHub'
import { usePartnerProgram } from '../../hooks/usePartnerProgram'
import type { PartnerTier } from '../../types/partnerHub'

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
  // Every number comes from the programme settings; a line that needs one waits for them.
  const values = program ? { days: program.reviewDays, min: num(program.minWithdrawal), payoutDays: program.payoutDays, returnDays: program.returnDays } : null

  return (
    <StorePage>
      <ProgramHero program={program} failed={failed} isPartner={Boolean(hub?.isPartner)} />

      <section className="pp-wrap rounded-[var(--pp-r3,20px)] bg-[var(--pp-card)] py-11 lg:rounded-[var(--pp-r3,20px)] lg:py-[84px]">
        <h2 className="pp-h2 mb-6 lg:mb-11">{t('program.stepsTitle')}</h2>
        <ol className="grid gap-7 lg:grid-cols-3 lg:gap-12">
          {STEPS.map(({ id, icon: Icon }, i) => (
            <li key={id} className="flex gap-4 lg:flex-col">
              <span className="pp-ic big max-lg:!size-[54px] max-lg:!rounded-[var(--pp-r3,20px)]">
                <Icon size={28} strokeWidth={1.5} aria-hidden />
              </span>
              <div>
                <h3 className="pp-h3 lg:!text-[22px]">
                  <span className="pp-n">{i + 1}.</span> {t(`program.steps.${id}.title`)}
                </h3>
                <p className="pp-m mt-1 max-w-[320px]">{values ? t(`program.steps.${id}.text`, values) : null}</p>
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
                {t(`program.ways.${id}.text`)}
              </p>
            </article>
          ))}
        </div>
      </section>

      {program?.tiers.length ? <Calculator tiers={program.tiers} averageOrder={program.banners?.page.averageOrder ?? 450} /> : null}

      <section className="pp-wrap grid gap-2 py-11 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-[90px]">
        <h2 className="pp-h2">{t('program.faqTitle')}</h2>
        <div className="pp-lines">
          {(['followers', 'payout', 'when'] as const).map((id) => (
            <div key={id} className="py-[22px]">
              <h3 className="pp-h3">{t(`program.faq.${id}.q`)}</h3>
              <p className="pp-m mt-1">{values ? t(`program.faq.${id}.a`, values) : null}</p>
            </div>
          ))}
        </div>
      </section>
    </StorePage>
  )
}

function Calculator({ tiers, averageOrder }: { tiers: PartnerTier[]; averageOrder: number }) {
  const { t } = useTranslation('hub')
  const [orders, setOrders] = useState(20)
  const sales = orders * averageOrder
  return (
    <section className="pp-wrap">
      <div className="flex flex-col gap-6 rounded-[var(--pp-r3,20px)] bg-[var(--pp-soft)] px-[22px] py-8 lg:flex-row lg:items-center lg:gap-16 lg:rounded-[var(--pp-r3,20px)] lg:p-16">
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
              className="h-7 w-full accent-[var(--pp-brand)]"
            />
          </label>
          <p className="pp-m pp-s">
            {t(tiers.length > 1 ? 'program.calc.noteTiers' : 'program.calc.note', { avg: num(averageOrder) })}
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
