// src/pages/admin/AdminPartnerContentSettingsPage.tsx — what the content section is connected to, then its timings and limits.
import { CircleHelp, Clock, Plug, RefreshCw, Sparkles } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { getContentSettings, metaSync, saveContentSettings, testConnection } from '../../api/partnerContent.admin'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard, StatusBadge, type StatusTone } from '../../components/admin/partners/hub/kit'
import { NumberRow, SettingsSection } from '../../components/admin/partners/SettingsParts'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { FacebookIcon, InstagramIcon } from '../../components/partners/account/parts'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { ContentSettings, ContentSettingsPatch, TestResult, TestWhat } from '../../types/partnerContentAdmin'

const TIMES = [
  { key: 'autoConfirmHours', unit: 'hours', min: 1, max: 240 },
  { key: 'reminderDays', unit: 'days', min: 0, max: 30 },
  { key: 'extendDays', unit: 'days', min: 1, max: 30 },
  { key: 'uploadReminderHour', unit: 'oclock', min: 0, max: 23 },
  { key: 'storyReminderHours', unit: 'hours', min: 1, max: 23 },
] as const
const LIMITS = [
  { key: 'videoMb', unit: 'mb', min: 1, max: 2000 },
  { key: 'imageMb', unit: 'mb', min: 1, max: 100 },
  { key: 'screenshotMb', unit: 'mb', min: 1, max: 100 },
  { key: 'minFreeGb', unit: 'gb', min: 0, max: 1000 },
] as const
type Draft = Record<string, string>
const draftOf = (s: ContentSettings): Draft => ({ ...Object.fromEntries(TIMES.map((x) => [x.key, String(s[x.key])])), ...Object.fromEntries(LIMITS.map((x) => [x.key, String(s.limits[x.key])])), model: s.ai.model })

type State = 'on' | 'off' | 'down' | 'missing' | 'approval'
const TONE: Record<State, StatusTone> = { on: 'ok', off: 'neutral', down: 'danger', missing: 'warn', approval: 'warn' }

export function AdminPartnerContentSettingsPage() {
  const { t, date, num } = useCT()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const { data, loading, reload } = useApi((signal) => getContentSettings({ signal }), [])
  const { busy, run } = useAct(reload)
  const [tests, setTests] = useState<Partial<Record<TestWhat, TestResult>>>({})
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>

  const { meta, ai } = data
  const health = meta.health
  const state = (on: boolean): State => (!meta.tokenSet ? 'missing' : !(meta.enabled && on) ? 'off' : health?.ok === false ? 'down' : 'on')
  const save = (key: string, body: ContentSettingsPatch) => void run(key, () => saveContentSettings(body), t('content.toast.saved'))
  /** The connection as a whole is on while one of its parts is. */
  const flip = (key: 'igTags' | 'fbMentions' | 'stories', on: boolean) => {
    const parts = { igTags: meta.enabled && meta.igTags, fbMentions: meta.enabled && meta.fbMentions, stories: meta.enabled && meta.stories, [key]: on }
    save(key, { meta: { ...parts, enabled: Object.values(parts).some(Boolean) } })
  }
  const test = (what: TestWhat) => void run(`test:${what}`, async () => {
    const result = (await testConnection(what)).data
    if (result) setTests((old) => ({ ...old, [what]: result }))
  })
  const sync = () => void run('sync', async () => {
    const r = (await metaSync()).data
    if (r) toast.success(t('content.settings.syncDone'), t('content.settings.syncResult', { found: num(r.found), n: num(r.new), u: num(r.updated) }))
  })
  const card = (what: TestWhat) => ({ canUpdate, busy, onTest: () => test(what), result: tests[what] })
  const aiState: State = !ai.available ? 'missing' : ai.enabled ? 'on' : 'off'

  return (
    <div className="pa flex flex-col gap-8">
      <AdminPageHeader title={t('content.settings.title')} subtitle={t('content.settings.subtitle')} />
      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <Connection {...card('instagram')} id="instagram" icon={<InstagramIcon size={20} />} state={state(meta.igTags)} canSwitch={meta.tokenSet} on={meta.enabled && meta.igTags} onSwitch={(v) => flip('igTags', v)}
          extra={canUpdate && state(meta.igTags) !== 'off' && meta.tokenSet ? <AdminButton size="sm" variant="ghost" loading={busy === 'sync'} disabled={busy !== null} onClick={sync}><RefreshCw size={14} aria-hidden /> {t('content.settings.sync')}</AdminButton> : null}>
          {health?.lastSyncAt ? <p className="flex items-center gap-1.5"><Clock size={13} aria-hidden /> {t('content.settings.lastSync')} {date(health.lastSyncAt, true)}</p> : null}
          {state(meta.igTags) === 'down' && health?.lastError ? <p dir="ltr" className="text-start break-words">{health.lastError}</p> : null}
        </Connection>
        <Connection {...card('facebook')} id="facebook" icon={<FacebookIcon size={20} />} state={state(meta.fbMentions)} canSwitch={meta.tokenSet} on={meta.enabled && meta.fbMentions} onSwitch={(v) => flip('fbMentions', v)} />
        <Connection id="stories" icon={<CircleHelp size={20} aria-hidden />} state={meta.enabled && meta.stories ? state(true) : 'approval'} canUpdate={canUpdate} busy={busy} canSwitch={meta.enabled && meta.stories} on={meta.enabled && meta.stories} onSwitch={(v) => flip('stories', v)} />
        <Connection {...card('ai')} id="ai" icon={<Sparkles size={20} aria-hidden />} state={aiState} canSwitch={ai.available} on={ai.enabled} onSwitch={(v) => save('ai', { ai: { enabled: v } })} />
      </div>
      <Numbers key={JSON.stringify(draftOf(data))} data={data} canUpdate={canUpdate} busy={busy === 'numbers'} onSave={(body) => save('numbers', body)} />
    </div>
  )
}

interface ConnectionProps {
  id: 'instagram' | 'facebook' | 'stories' | 'ai'
  icon: ReactNode
  state: State
  on: boolean
  canSwitch: boolean
  canUpdate: boolean
  busy: string | null
  onSwitch: (on: boolean) => void
  onTest?: () => void
  result?: TestResult
  extra?: ReactNode
  children?: ReactNode
}

/** One thing we read from: what it brings, whether it works, and what it lacks. */
function Connection({ id, icon, state, on, canSwitch, canUpdate, busy, onSwitch, onTest, result, extra, children }: ConnectionProps) {
  const { t, num } = useCT()
  return (
    <section aria-label={t(`content.settings.c_${id}`)} className="admin-glass-strong flex flex-col gap-4 p-5" data-testid={`connection-${id}`}>
      <div className="flex items-start gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/12 text-accent">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="flex flex-wrap items-center gap-2 text-base font-bold text-primary-text">{t(`content.settings.c_${id}`)} <StatusBadge tone={TONE[state]}>{t(`content.settings.st_${state}`)}</StatusBadge></h2>
          <p className="mt-1 text-sm leading-6 text-primary-text/75">{t(`content.settings.c_${id}Help`)}</p>
        </div>
      </div>
      {state === 'missing' ? <p className="rounded-xl bg-support-warning/10 px-3.5 py-2.5 text-sm leading-6 text-primary-text">{t(id === 'ai' ? 'content.settings.needGemini' : 'content.settings.needMeta')}</p> : null}
      {children ? <div className="flex flex-col gap-1 text-xs text-primary-text/70 empty:hidden">{children}</div> : null}
      {result ? (
        <p role="status" data-testid="test-result" className={cn('rounded-xl px-3.5 py-2.5 text-sm leading-6 text-primary-text', result.ok ? 'bg-support-success/10' : 'bg-support-error/10')}>
          {result.ok ? t(`content.settings.ok_${id}`, { name: `\u2068${result.name ?? '—'}\u2069`, n: num(result.followers ?? 0) }) : t(`content.settings.bad_${result.reason ?? 'other'}`)}
          {!result.ok && result.reason === 'other' && result.error ? <span dir="ltr" className="mt-1 block text-start text-xs break-words text-primary-text/70">{result.error}</span> : null}
        </p>
      ) : null}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-primary-text/[0.08] pt-4">
        <AdminSwitch checked={on} disabled={!canUpdate || !canSwitch || busy !== null} onChange={onSwitch} label={t(on ? 'content.settings.isOn' : 'content.settings.isOff')} className="w-auto!" />
        <span className="flex flex-wrap gap-2">
          {extra}
          {canUpdate && onTest ? <AdminButton size="sm" variant="secondary" loading={busy === `test:${id}`} disabled={busy !== null || state === 'missing'} onClick={onTest}><Plug size={14} aria-hidden /> {t('content.settings.test')}</AdminButton> : null}
        </span>
      </div>
    </section>
  )
}

function Numbers({ data, canUpdate, busy, onSave }: { data: ContentSettings; canUpdate: boolean; busy: boolean; onSave: (body: ContentSettingsPatch) => void }) {
  const { t } = useCT()
  const first = draftOf(data)
  const [draft, setDraft] = useState<Draft>(first)
  const set = (key: string) => (value: string) => setDraft((d) => ({ ...d, [key]: value }))
  const bad = (x: { key: string; min: number; max: number }) => draft[x.key] === '' || !Number.isInteger(Number(draft[x.key])) || Number(draft[x.key]) < x.min || Number(draft[x.key]) > x.max
  const wrong = [...TIMES, ...LIMITS].some(bad) || !draft.model.trim()
  const changed = Object.keys(first).some((k) => first[k] !== draft[k])
  // Leaving with unsaved numbers loses them; the browser asks first.
  useEffect(() => {
    if (!changed) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [changed])
  const save = () => onSave({ ...Object.fromEntries(TIMES.map((x) => [x.key, Number(draft[x.key])])), limits: Object.fromEntries(LIMITS.map((x) => [x.key, Number(draft[x.key])])), ai: { model: draft.model.trim() } })
  const row = (x: { key: string; unit: string; min: number; max: number }, help: string) => (
    <NumberRow key={x.key} label={t(`content.settings.${x.key}`)} help={help} unit={t(`content.settings.u_${x.unit}`)} value={draft[x.key]} min={x.min} max={x.max} disabled={!canUpdate} error={bad(x) ? t('content.settings.badNumber', { min: x.min, max: x.max }) : undefined} onChange={set(x.key)} />
  )
  return (
    <>
      <SettingsSection title={t('content.settings.timeTitle')} subtitle={t('content.settings.timeHelp')}>{TIMES.map((x) => row(x, t(`content.settings.${x.key}Help`)))}</SettingsSection>
      <SettingsSection title={t('content.settings.limitsTitle')} subtitle={t('content.settings.limitsHelp')}>{LIMITS.map((x) => row(x, t(`content.settings.${x.key}Help`)))}</SettingsSection>
      <SettingsSection title={t('content.settings.aiModel')} subtitle={t('content.settings.aiModelHelp')}>
        <div className="py-4"><input dir="ltr" aria-label={t('content.settings.aiModel')} className={cn(adminInputClass, 'max-w-sm')} value={draft.model} disabled={!canUpdate} onChange={(e) => set('model')(e.target.value)} /></div>
      </SettingsSection>
      {changed && canUpdate ? (
        <div role="status" className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary-text/15 bg-[var(--admin-popover-bg)] px-4 py-3 shadow-lg">
          <span className="text-sm text-primary-text">{t('content.settings.unsaved')}</span>
          <span className="flex gap-2"><AdminButton variant="ghost" onClick={() => setDraft(first)}>{t('common.cancel')}</AdminButton><AdminButton loading={busy} disabled={wrong} onClick={save}>{t('common.save')}</AdminButton></span>
        </div>
      ) : null}
    </>
  )
}
