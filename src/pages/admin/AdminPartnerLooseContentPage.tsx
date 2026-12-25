// Posts Meta found that nobody submitted: of our partners here, of accounts we don't know in AdminPartnerUnownedContentPage.
import { CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { getLoose } from '../../api/partnerContent.admin'
import { useCT } from '../../components/admin/partners/content/helpers'
import { KnownGroup } from '../../components/admin/partners/content/LooseCards'
import { LooseHeader, MoreGroups } from '../../components/admin/partners/content/LooseHeader'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'

const PAGE = 10

export function AdminPartnerLooseContentPage() {
  const { t, num } = useCT()
  const { can } = useAdminPermissions()
  const { data, loading, reload } = useApi((signal) => getLoose({ signal }), [])
  const [shown, setShown] = useState(PAGE)
  if (!data) return loading ? <LoadingBlock /> : <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>
  const canUpdate = can('partnerContent', 'update')
  return (
    <div className="pa flex flex-col gap-5">
      <LooseHeader title={t('content.loose.title')} subtitle={t('content.loose.subtitle')} data={data} canUpdate={canUpdate} onSynced={reload} note={data.waiting ? t('content.loose.waiting', { n: num(data.waiting) }) : null} />
      {data.known.length ? <div className="grid items-start gap-5 xl:grid-cols-2">{data.known.slice(0, shown).map((g) => <KnownGroup key={g.key} g={g} metaOn={data.metaOn} canUpdate={canUpdate} onChanged={reload} />)}</div>
        : <SectionCard><EmptyState bare icon={<CheckCircle2 size={22} aria-hidden />} title={t('content.loose.empty_known')} description={t('content.loose.emptyHelp_known')} /></SectionCard>}
      <MoreGroups left={data.known.length - shown} onMore={() => setShown(shown + PAGE)} />
    </div>
  )
}
