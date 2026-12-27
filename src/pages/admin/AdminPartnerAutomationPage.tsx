// src/pages/admin/AdminPartnerAutomationPage.tsx — the messages partners get on their own, laid out in the order they arrive.
import { Banknote, BellRing, Clock, Hand, Lightbulb, Link2, Megaphone, MessageCircle, MoonStar, PartyPopper, ShoppingBag, Trophy, type LucideIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getAutomation, saveAutomation } from '../../api/partnerAutomation'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, IconTile, LoadingBlock, Pill, SectionCard, type TileTone } from '../../components/admin/partners/hub/kit'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { AutomationData, AutomationPatch, NoticeKey } from '../../types/partnerAutomation'

type SeriesName = 'welcome' | 'idle'
const SERIES: Record<SeriesName, { icon: LucideIcon; tone: TileTone; steps: [string, LucideIcon][] }> = {
  welcome: { icon: Hand, tone: 'accent', steps: [['welcomeEarn', Banknote], ['welcomeShare', Link2], ['welcomeStart', Megaphone]] },
  idle: { icon: MoonStar, tone: 'warning', steps: [['idle1', Link2], ['idle2', Lightbulb], ['idle3', MessageCircle]] },
}
const NOTICES: [NoticeKey, LucideIcon, TileTone][] = [['firstSale', PartyPopper, 'accent'], ['newSale', ShoppingBag, 'success'], ['commissionReady', Banknote, 'success'], ['challengeClose', Trophy, 'warning']]

export function AdminPartnerAutomationPage() {
  const { t } = useCT()
  const { can } = useAdminPermissions()
  const { data, loading, error, reload, setData } = useApi((signal) => getAutomation(signal), [])
  const { busy, run } = useAct()
  const editable = can('partners', 'update')
  const save = (key: string, body: AutomationPatch) => run(key, async () => setData((await saveAutomation(body)).data ?? null), t('common.saved'))

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('auto.title')} subtitle={t('auto.subtitle')} />
      {!data ? (
        loading || !error ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : (
        <>
          <p className="flex items-start gap-2.5 text-sm leading-6 text-primary-text/70">
            <Clock size={16} className="mt-1 shrink-0 text-accent" aria-hidden />
            {t('auto.note', { from: data.hours.from, to: data.hours.to - 12 })}
          </p>
          {(['welcome', 'idle'] as const).map((name) => (
            <Series key={`${name}${JSON.stringify(data[name])}`} name={name} data={data} editable={editable} busy={busy === name} onSave={(body) => void save(name, { [name]: body })} />
          ))}
          <SectionCard
            title={<span className="flex items-center gap-3"><IconTile tone="success"><BellRing size={18} /></IconTile>{t('auto.events')}</span>}
            subtitle={<span className="mt-1.5 block max-w-prose text-sm leading-6">{t('auto.eventsText')}</span>}
          >
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {NOTICES.map(([key, Icon, tone]) => (
                <div key={key} className="flex flex-col gap-3 rounded-2xl border border-primary-text/10 p-4">
                  <AdminSwitch
                    checked={data.events[key]} disabled={!editable || busy !== null} onChange={(on) => void save(key, { events: { [key]: on } })}
                    label={<span className="flex items-center gap-2.5 font-semibold"><IconTile tone={data.events[key] ? tone : 'neutral'}><Icon size={17} /></IconTile>{t(`auto.${key}`)}</span>}
                    className="flex-row-reverse items-center justify-between"
                  />
                  <p className="flex-1 text-sm leading-6 text-primary-text/70">{t(`auto.${key}Text`)}</p>
                  <Sent data={data} name={key} />
                </div>
              ))}
            </div>
          </SectionCard>
        </>
      )}
    </div>
  )
}

function Sent({ data, name }: { data: AutomationData; name: string }) {
  const { t, num } = useCT()
  const n = data.sent[name] ?? 0
  return <p className="text-xs text-primary-text/70">{n ? t('auto.sent', { n: num(n), days: data.countedDays }) : t('auto.notSent', { days: data.countedDays })}</p>
}

/** A series as a line of days; under each day, the message as the partner reads it. */
function Series({ name, data, editable, busy, onSave }: { name: SeriesName; data: AutomationData; editable: boolean; busy: boolean; onSave: (body: { enabled: boolean; days: number[] }) => void }) {
  const { t, date } = useCT()
  const { t: words } = useTranslation('hub')
  const id = useId()
  const saved = data[name]
  const { icon: Icon, tone, steps } = SERIES[name]
  const [enabled, setEnabled] = useState(saved.enabled)
  const [days, setDays] = useState(saved.days.map(String))
  const bad = days.map((d, i) => {
    const n = Number(d)
    if (!Number.isInteger(n) || n < 1 || n > 90) return t('auto.badDays')
    return i > 0 && n <= Number(days[i - 1]) ? t('auto.badOrder') : undefined
  })
  const changed = enabled !== saved.enabled || days.join() !== saved.days.join()
  const undo = () => {
    setEnabled(saved.enabled)
    setDays(saved.days.map(String))
  }
  return (
    <GlassCard strong padding="none" className="min-w-0 overflow-hidden" role="region" aria-labelledby={id}>
      <div className="flex items-start gap-3.5 p-4 sm:p-5">
        <IconTile tone={enabled ? tone : 'neutral'} className="size-11"><Icon size={21} /></IconTile>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 id={id} className="text-base font-bold text-primary-text">{t(`auto.${name}`)}</h2>
            <Pill tone={saved.enabled ? 'success' : 'neutral'}>{saved.enabled && saved.since ? t('auto.since', { date: date(saved.since) }) : t('auto.off')}</Pill>
          </div>
          <p className="mt-1 max-w-prose text-sm leading-6 text-primary-text/70">{t(`auto.${name}Text`)} {t(`auto.${name}Help`)}</p>
        </div>
        <span className="w-11 shrink-0"><AdminSwitch checked={enabled} disabled={!editable} onChange={setEnabled} label={<span className="sr-only">{t(`auto.${name}On`)}</span>} /></span>
      </div>

      <ol className="grid px-4 pb-5 sm:px-5 lg:grid-cols-3">
        {steps.map(([key, StepIcon], i) => (
          <li key={key} className="relative flex gap-3 pb-5 last:pb-0 lg:flex-col lg:pb-0 lg:pe-4 lg:last:pe-0">
            {i < steps.length - 1 && <span aria-hidden className={cn('absolute start-[17px] top-9 bottom-0 w-0.5 lg:start-9 lg:end-0 lg:top-[17px] lg:bottom-auto lg:h-0.5 lg:w-auto', enabled ? 'bg-accent/35' : 'bg-primary-text/10')} />}
            <span aria-hidden className={cn('relative flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums transition-colors', enabled ? 'bg-accent text-on-emphasis' : 'bg-surface-muted text-primary-text/70')}>{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <label className="flex min-h-9 flex-wrap items-center gap-2 text-sm font-medium text-primary-text lg:min-h-0">
                {t(`auto.${name}After`)}
                <input
                  type="number" dir="ltr" min={1} max={90} disabled={!editable} value={days[i]}
                  aria-label={t('auto.dayOf', { title: words(`pNews.${key}.title`) })} aria-invalid={Boolean(bad[i]) || undefined}
                  onChange={(e) => setDays(days.map((d, k) => (k === i ? e.target.value : d)))}
                  className={cn('h-9 w-14 border bg-primary-text/[0.04] text-center text-sm font-bold tabular-nums text-primary-text outline-none [appearance:textfield] focus-visible:ring-2 disabled:opacity-60 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none', bad[i] ? 'border-support-error/60 focus-visible:ring-support-error/25' : 'border-primary-text/15 hover:border-primary-text/30 focus-visible:border-accent/60 focus-visible:ring-accent/25')}
                />
                {t('common.days')}
              </label>
              {bad[i] && <p role="alert" className="text-xs font-medium text-support-error">{bad[i]}</p>}
              <div className="flex flex-1 items-start gap-3 rounded-2xl bg-primary-text/[0.05] p-3.5">
                <IconTile tone={enabled ? tone : 'neutral'}><StepIcon size={17} /></IconTile>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary-text">{words(`pNews.${key}.title`)}</p>
                  <p className="mt-0.5 text-sm leading-6 text-primary-text/70">{words(`pNews.${key}.text`, { code: t('auto.theCode'), rate: 20 })}</p>
                </div>
              </div>
              <Sent data={data} name={key} />
            </div>
          </li>
        ))}
      </ol>

      {changed && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-accent/25 bg-accent/[0.08] px-4 py-3 sm:px-5" role="status">
          <span className="text-sm font-medium text-primary-text">{t(enabled && !saved.enabled ? `auto.${name}Turning` : 'auto.unsaved')}</span>
          <span className="flex gap-2">
            <AdminButton variant="ghost" disabled={busy} onClick={undo}>{t('auto.undo')}</AdminButton>
            <AdminButton loading={busy} disabled={bad.some(Boolean)} onClick={() => onSave({ enabled, days: days.map(Number) })}>{t('common.save')}</AdminButton>
          </span>
        </div>
      )}
    </GlassCard>
  )
}
