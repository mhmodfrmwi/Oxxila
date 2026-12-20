// src/pages/admin/AdminPartnerContentSettingsPage.tsx — Meta and AI switches, timings and file limits.
import { CheckCircle2, Plug, RefreshCw, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getContentSettings, metaSync, metaTest, saveContentSettings } from '../../api/partnerContent.admin'
import { AdminPageHeader } from '../../components/admin/layout/AdminPageHeader'
import { ErrorBlock, LoadingBlock, Pill, SectionCard } from '../../components/admin/partners/hub/kit'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { AdminField } from '../../components/admin/ui/AdminField'
import { AdminSwitch } from '../../components/admin/ui/AdminSwitch'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { useToast } from '../../context/ToastContext'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { ContentSettings, ContentSettingsPatch, MetaTestResult } from '../../types/partnerContentAdmin'

type Draft = {
  enabled: boolean
  igTags: boolean
  fbMentions: boolean
  stories: boolean
  aiEnabled: boolean
  model: string
  nums: Record<'autoConfirmHours' | 'reminderDays' | 'extendDays' | 'uploadReminderHour' | 'storyReminderHours', string>
  limits: Record<'videoMb' | 'imageMb' | 'screenshotMb' | 'minFreeGb', string>
}

const toDraft = (s: ContentSettings): Draft => ({
  enabled: s.meta.enabled,
  igTags: s.meta.igTags,
  fbMentions: s.meta.fbMentions,
  stories: s.meta.stories,
  aiEnabled: s.ai.enabled,
  model: s.ai.model,
  nums: {
    autoConfirmHours: String(s.autoConfirmHours),
    reminderDays: String(s.reminderDays),
    extendDays: String(s.extendDays),
    uploadReminderHour: String(s.uploadReminderHour),
    storyReminderHours: String(s.storyReminderHours),
  },
  limits: { videoMb: String(s.limits.videoMb), imageMb: String(s.limits.imageMb), screenshotMb: String(s.limits.screenshotMb), minFreeGb: String(s.limits.minFreeGb) },
})

const NUM_KEYS = ['autoConfirmHours', 'reminderDays', 'extendDays', 'uploadReminderHour', 'storyReminderHours'] as const
const LIMIT_KEYS = ['videoMb', 'imageMb', 'screenshotMb', 'minFreeGb'] as const

export function AdminPartnerContentSettingsPage() {
  const { t, date, err, num } = useCT()
  const toast = useToast()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const { data, loading, reload } = useApi((signal) => getContentSettings({ signal }), [])
  const [draft, setDraft] = useState<Draft | null>(null)
  const [test, setTest] = useState<MetaTestResult | null>(null)
  const { busy, run } = useAct()
  useEffect(() => {
    if (data) setDraft(toDraft(data))
  }, [data])

  if (!data || !draft) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>

  const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(data))
  const health = data.meta.health
  const metaOn = draft.enabled
  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d))

  async function save() {
    if (!draft) return
    const body: ContentSettingsPatch = {
      meta: { enabled: draft.enabled, igTags: draft.igTags, fbMentions: draft.fbMentions, stories: draft.stories },
      ai: { enabled: draft.aiEnabled, model: draft.model.trim() },
      limits: {},
    }
    for (const k of NUM_KEYS) body[k] = Number(draft.nums[k])
    for (const k of LIMIT_KEYS) body.limits![k] = Number(draft.limits[k])
    if (!data?.ai.available) delete body.ai!.enabled
    await run('save', async () => {
      await saveContentSettings(body)
      reload()
    }, t('content.toast.saved'))
  }
  async function doTest() {
    setTest(null)
    await run('test', async () => setTest((await metaTest()).data ?? null))
  }
  async function doSync() {
    try {
      const r = (await metaSync()).data
      toast.success(t('content.settings.syncDone'), r ? t('content.settings.syncResult', { found: r.found, n: r.new, u: r.updated }) : undefined)
      reload()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    }
  }
  const switches: { key: 'igTags' | 'fbMentions' | 'stories'; needsApproval?: boolean }[] = [{ key: 'igTags' }, { key: 'fbMentions', needsApproval: true }, { key: 'stories', needsApproval: true }]
  const intField = (value: string, onChange: (v: string) => void, id: string, describedBy?: string) => (
    <input id={id} aria-describedby={describedBy} type="number" inputMode="numeric" className={cn(adminInputClass, 'max-w-[160px]')} value={value} disabled={!canUpdate} onChange={(e) => onChange(e.target.value)} />
  )

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title={t('content.settings.title')}
        subtitle={t('content.settings.subtitle')}
        actions={canUpdate ? <AdminButton disabled={!dirty} loading={busy === 'save'} onClick={() => void save()}>{t('common.save')}</AdminButton> : undefined}
      />

      <SectionCard title={t('content.settings.metaTitle')} subtitle={t('content.settings.metaHelp')}>
        {!data.meta.tokenSet && <p className="rounded-xl bg-support-warning/10 px-4 py-2.5 text-sm text-support-warning">{t('content.settings.noToken')}</p>}
        <div className="flex flex-col gap-4">
          <AdminSwitch checked={draft.enabled} disabled={!canUpdate} onChange={(v) => patch({ enabled: v })} label={t('content.settings.metaEnabled')} description={t('content.settings.metaEnabledHelp')} />
          <div className="flex flex-col gap-4 border-s-2 border-primary-text/10 ps-4">
            {switches.map((s) => (
              <AdminSwitch
                key={s.key}
                checked={draft[s.key]}
                disabled={!canUpdate || !metaOn}
                onChange={(v) => patch({ [s.key]: v } as Partial<Draft>)}
                label={<span className="inline-flex flex-wrap items-center gap-2">{t(`content.settings.${s.key}`)}{s.needsApproval && <Pill tone="warning">{t('content.settings.needsApproval')}</Pill>}</span>}
                description={t(`content.settings.${s.key}Help`)}
              />
            ))}
          </div>
        </div>

        <div className={cn('flex flex-col gap-2 rounded-2xl border p-4', !metaOn ? 'border-primary-text/10 bg-primary-text/[0.025]' : health?.ok === false ? 'border-support-error/30 bg-support-error/[0.06]' : 'border-support-success/30 bg-support-success/[0.06]')} data-testid="meta-health">
          <p className="flex items-center gap-2 text-sm font-bold text-primary-text">
            {!metaOn ? <Plug size={16} aria-hidden /> : health?.ok === false ? <TriangleAlert size={16} className="text-support-error" aria-hidden /> : <CheckCircle2 size={16} className="text-support-success" aria-hidden />}
            {!metaOn ? t('content.settings.healthOff') : health?.ok === false ? t('content.settings.healthDown') : t('content.settings.healthOk')}
          </p>
          <dl className="grid gap-x-6 gap-y-1 text-xs text-primary-text/70 sm:grid-cols-2">
            <div><dt className="inline text-primary-text/50">{t('content.settings.lastOk')}: </dt><dd className="inline">{date(health?.lastOkAt, true)}</dd></div>
            <div><dt className="inline text-primary-text/50">{t('content.settings.lastSync')}: </dt><dd className="inline">{date(health?.lastSyncAt, true)}</dd></div>
            {health?.lastError && <div className="sm:col-span-2"><dt className="inline text-primary-text/50">{t('content.settings.lastError')}: </dt><dd className="inline break-words" dir="ltr">{health.lastError}</dd></div>}
            <div><dt className="inline text-primary-text/50">{t('content.settings.account')}: </dt><dd className="inline" dir="ltr">{data.meta.igUser ?? '—'}</dd></div>
          </dl>
          {canUpdate && (
            <div className="mt-1 flex flex-wrap gap-2">
              <AdminButton size="sm" variant="secondary" loading={busy === 'test'} disabled={!data.meta.tokenSet} onClick={() => void doTest()}><Plug size={14} aria-hidden /> {t('content.settings.test')}</AdminButton>
              <AdminButton size="sm" variant="secondary" loading={busy === 'sync'} disabled={!data.meta.tokenSet || !data.meta.enabled || !data.meta.igTags || dirty} onClick={() => void run('sync', doSync)}><RefreshCw size={14} aria-hidden /> {t('content.settings.sync')}</AdminButton>
            </div>
          )}
          {canUpdate && dirty && <p className="text-xs text-primary-text/55">{t('content.settings.saveFirst')}</p>}
          {test && (
            <p className={cn('rounded-lg px-3 py-2 text-sm', test.ok ? 'bg-support-success/10 text-support-success' : 'bg-support-error/10 text-support-error')} role="status" data-testid="meta-test-result">
              {test.ok ? t('content.settings.testOk', { name: test.account?.username ?? '—', followers: test.account?.followers != null ? num(test.account.followers) : '—', tags: test.tagsVisible }) : t('content.settings.testFail', { error: test.error ?? '' })}
            </p>
          )}
        </div>
      </SectionCard>

      <SectionCard title={t('content.settings.aiTitle')} subtitle={t('content.settings.aiHelp')}>
        <AdminSwitch checked={draft.aiEnabled} disabled={!canUpdate || !data.ai.available} onChange={(v) => patch({ aiEnabled: v })} label={t('content.settings.aiEnabled')} description={t('content.settings.aiEnabledHelp')} />
        {!data.ai.available && <p className="rounded-xl bg-support-warning/10 px-4 py-2.5 text-sm text-support-warning">{t('content.settings.aiNoKey')}</p>}
        <AdminField label={t('content.settings.aiModel')} help={t('content.settings.aiModelHelp')}>
          {({ id, describedBy }) => <input id={id} aria-describedby={describedBy} dir="ltr" className={cn(adminInputClass, 'max-w-sm')} value={draft.model} disabled={!canUpdate} onChange={(e) => patch({ model: e.target.value })} />}
        </AdminField>
      </SectionCard>

      <SectionCard title={t('content.settings.timeTitle')} subtitle={t('content.settings.timeHelp')}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NUM_KEYS.map((k) => (
            <AdminField key={k} label={t(`content.settings.${k}`)} help={t(`content.settings.${k}Help`)}>
              {({ id, describedBy }) => intField(draft.nums[k], (v) => patch({ nums: { ...draft.nums, [k]: v } }), id, describedBy)}
            </AdminField>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={t('content.settings.limitsTitle')} subtitle={t('content.settings.limitsHelp')}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LIMIT_KEYS.map((k) => (
            <AdminField key={k} label={t(`content.settings.${k}`)}>
              {({ id }) => intField(draft.limits[k], (v) => patch({ limits: { ...draft.limits, [k]: v } }), id)}
            </AdminField>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}
