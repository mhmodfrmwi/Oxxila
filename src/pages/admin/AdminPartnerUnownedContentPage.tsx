// Posts of accounts we don't know: keep them in the media library, say whose they are, or ignore them.
import { CheckCircle2, FolderOpen } from 'lucide-react'
import { useState } from 'react'
import { getLoose } from '../../api/partnerContent.admin'
import { useCT } from '../../components/admin/partners/content/helpers'
import { UnknownGroup } from '../../components/admin/partners/content/LooseCards'
import { LooseHeader, MoreGroups } from '../../components/admin/partners/content/LooseHeader'
import { UploadDialog } from '../../components/admin/partners/content/parts'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { ErrorBlock, LoadingBlock, SectionCard, Segmented } from '../../components/admin/partners/hub/kit'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'

const PAGE = 10
type Side = 'todo' | 'kept'

export function AdminPartnerUnownedContentPage() {
  const { t, num } = useCT()
  const { can } = useAdminPermissions()
  const { data, loading, reload } = useApi((signal) => getLoose({ signal }), [])
  const [side, setSide] = useState<Side>('todo')
  const [shown, setShown] = useState(PAGE)
  const [upload, setUpload] = useState<{ id: string; refused: boolean } | null>(null)
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  const canUpdate = can('partnerContent', 'update')
  const of = (which: Side) => data.unknown.map((g) => ({ ...g, posts: g.posts.filter((p) => (p.file.state === 'saved') === (which === 'kept')) })).filter((g) => g.posts.length)
  const count = (which: Side) => of(which).reduce((sum, g) => sum + g.posts.length, 0)
  const groups = of(side)
  return (
    <div className="pa flex flex-col gap-5">
      <LooseHeader title={t('content.unowned.title')} subtitle={t('content.unowned.subtitle')} data={data} canUpdate={canUpdate} onSynced={reload}>
        <Segmented<Side> value={side} label={t('content.unowned.show')} onChange={(v) => { setSide(v); setShown(PAGE) }} options={(['todo', 'kept'] as const).map((value) => ({ value, label: `${t(`content.unowned.${value}`)} (${num(count(value))})` }))} />
      </LooseHeader>
      {groups.length ? <div className="grid items-start gap-5 xl:grid-cols-2">{groups.slice(0, shown).map((g) => <UnknownGroup key={g.key} g={g} metaOn={data.metaOn} canUpdate={canUpdate} onChanged={reload} onUpload={(post, refused) => setUpload({ id: post._id, refused })} />)}</div>
        : <SectionCard><EmptyState bare icon={side === 'kept' ? <FolderOpen size={22} aria-hidden /> : <CheckCircle2 size={22} aria-hidden />} title={t(`content.unowned.empty_${side}`)} description={t(`content.unowned.emptyHelp_${side}`)} /></SectionCard>}
      <MoreGroups left={groups.length - shown} onMore={() => setShown(shown + PAGE)} />
      {/* Always here: a video goes on uploading after the dialog closes, and the list follows when it is in. */}
      <UploadDialog open={upload !== null} contentId={upload?.id ?? null} title={t('content.unowned.uploadTitle')} note={t(upload?.refused ? 'content.unowned.uploadRefused' : 'content.unowned.uploadHelp')} onClose={() => setUpload(null)} onDone={reload} />
    </div>
  )
}
