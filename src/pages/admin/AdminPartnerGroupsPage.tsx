// src/pages/admin/AdminPartnerGroupsPage.tsx — saved groups of partners, for messages, campaigns and challenges.
import { Mail, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getLevels } from '../../api/partnerAdmin'
import { deleteGroup, listGroups } from '../../api/partnerAutomation'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { GroupDrawer } from '../../components/admin/partners/groups/GroupDrawer'
import { groupLook, STARTS, type Start } from '../../components/admin/partners/groups/look'
import { ruleLines } from '../../components/admin/partners/groups/rules'
import { tierLabel, useApi, useMoneyFmt } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, IconTile, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { AvatarStack, RecipientsDialog } from '../../components/admin/partners/messages/MessageParts'
import { ConfirmDialog } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { GlassCard } from '../../components/admin/ui/GlassCard'
import { ADMIN_PARTNER_MESSAGES_PATH } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { PartnerGroup } from '../../types/partnerAutomation'

export function AdminPartnerGroupsPage() {
  const { t, num, lang } = useCT()
  const money = useMoneyFmt()
  const { can } = useAdminPermissions()
  const { data, loading, error, reload } = useApi((signal) => listGroups(signal), [])
  const levels = useApi(() => getLevels(), [])
  const { busy, run } = useAct(reload)
  const [editing, setEditing] = useState<PartnerGroup | Start | 'new' | null>(null)
  const [removing, setRemoving] = useState<PartnerGroup | null>(null)
  const [showing, setShowing] = useState<PartnerGroup | null>(null)
  const tiers = levels.data?.tiers ?? []
  const tierName = (key: string) => tierLabel(tiers.find((x) => x.key === key) ?? key, lang)
  const add = can('partners', 'create') ? <AdminButton onClick={() => setEditing('new')}><Plus size={16} aria-hidden />{t('groups.new')}</AdminButton> : undefined

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('groups.title')} subtitle={t('groups.subtitle')} actions={data?.length ? add : undefined} />
      {!data ? (
        loading || !error ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
      ) : data.length === 0 ? (
        <GlassCard strong className="flex flex-col items-center gap-6 py-10">
          <EmptyState bare className="py-0" icon={<IconTile className="size-14"><Users size={26} /></IconTile>} title={t('groups.empty')} description={t('groups.emptyText')} action={add} />
          {add && (
            <ul className="grid w-full max-w-3xl gap-3 sm:grid-cols-2">
              {STARTS.map((s) => {
                const { icon: Icon, tone } = groupLook(s.rules)
                return (
                  <li key={s.key}>
                    <button type="button" onClick={() => setEditing(s)} className="flex h-full w-full items-center gap-3 rounded-2xl border border-primary-text/10 p-4 text-start transition-colors hover:border-accent/50 hover:bg-accent/5">
                      <IconTile tone={tone}><Icon size={18} /></IconTile>
                      <span className="min-w-0"><b className="block text-sm font-semibold text-primary-text">{t(`groups.start.${s.key}`)}</b><span className="block text-sm leading-6 text-primary-text/70">{ruleLines(t, s.rules, tierName, money).join(' · ')}</span></span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </GlassCard>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((g) => {
            const { icon: Icon, tone } = groupLook(g.rules)
            return (
              <li key={g._id} className="flex min-w-0"><GlassCard strong padding="none" className="flex min-w-0 flex-1 flex-col">
                <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <IconTile tone={tone} className="size-11"><Icon size={20} /></IconTile>
                    <h2 className="min-w-0 flex-1 self-center break-words text-base font-bold text-primary-text">{g.name}</h2>
                    <span className="flex shrink-0">
                      {can('partners', 'update') && <AdminButton size="sm" variant="ghost" aria-label={t('groups.editName', { name: g.name })} onClick={() => setEditing(g)}><Pencil size={15} aria-hidden /></AdminButton>}
                      {can('partners', 'delete') && <AdminButton size="sm" variant="ghost" aria-label={t('groups.removeName', { name: g.name })} onClick={() => setRemoving(g)}><Trash2 size={15} aria-hidden /></AdminButton>}
                    </span>
                  </div>
                  <ul className="flex flex-wrap gap-1.5">
                    {ruleLines(t, g.rules, tierName, money).map((line) => <li key={line} className="rounded-lg bg-primary-text/[0.06] px-2.5 py-1 text-sm leading-6 text-primary-text">{line}</li>)}
                    {g.people.length > 0 && <li className="rounded-lg bg-accent/10 px-2.5 py-1 text-sm leading-6 text-accent">{t('groups.byHand', { count: g.people.length, n: num(g.people.length) })}</li>}
                  </ul>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-text/[0.07] px-4 py-3 sm:px-5">
                  <button type="button" disabled={!g.count} onClick={() => setShowing(g)} className="flex min-h-10 items-center gap-2.5 rounded-lg text-sm font-semibold text-primary-text enabled:hover:text-accent">
                    <AvatarStack people={g.members.slice(0, 3)} total={g.count} />
                    <span>{t('groups.count', { count: g.count, n: num(g.count) })}</span>
                  </button>
                  {can('partners', 'create') && g.count > 0 && (
                    <Link to={ADMIN_PARTNER_MESSAGES_PATH} state={{ group: g._id }} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent/10 px-3 text-sm font-medium text-accent transition-colors hover:bg-accent/20"><Mail size={15} aria-hidden />{t('groups.message')}</Link>
                  )}
                </div>
              </GlassCard></li>
            )
          })}
        </ul>
      )}
      {editing && <GroupDrawer key={editing === 'new' ? 'new' : '_id' in editing ? editing._id : editing.key} group={editing !== 'new' && '_id' in editing ? editing : null} start={editing !== 'new' && 'key' in editing ? editing : undefined} tiers={tiers} onClose={() => setEditing(null)} onSaved={reload} />}
      <RecipientsDialog open={showing !== null} title={showing?.name} onClose={() => setShowing(null)} people={showing?.members ?? []} />
      <ConfirmDialog
        open={removing !== null}
        danger
        title={t('groups.removeTitle', { name: removing?.name ?? '' })}
        lines={[t('groups.removeText')]}
        confirmLabel={t('groups.remove')}
        cancelLabel={t('common.cancel')}
        busy={busy === 'remove'}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && void run('remove', () => deleteGroup(removing._id), t('groups.removed')).then((ok) => ok && setRemoving(null))}
      />
    </div>
  )
}
