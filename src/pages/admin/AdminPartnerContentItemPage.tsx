// src/pages/admin/AdminPartnerContentItemPage.tsx — one post: the same view as the review, and everything else about it.
import { ArrowRight, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getContent, rateContent, updateContent } from '../../api/partnerContent.admin'
import { PostPane } from '../../components/admin/partners/content/ContentView'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { SourcePill, StatusPill } from '../../components/admin/partners/content/parts'
import { PostFile } from '../../components/admin/partners/content/PostFile'
import { Stars } from '../../components/admin/partners/content/Stars'
import { selectLikeClass, useApi, useMoneyFmt } from '../../components/admin/partners/hub/hooks'
import { ErrorBlock, Fact, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { ProductPicker } from '../../components/admin/partners/work/pickers'
import { ProductThumb } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { ADMIN_PARTNER_CONTENT_PATH } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import type { ContentDetail } from '../../types/partnerContentAdmin'

export function AdminPartnerContentItemPage() {
  const { id = '' } = useParams()
  const { t, date } = useCT()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const { data: c, loading, reload } = useApi((signal) => getContent(id, { signal }), [id])
  const back = (
    <Link to={ADMIN_PARTNER_CONTENT_PATH} className="inline-flex items-center gap-1 self-start text-sm text-accent hover:underline">
      <ArrowRight size={14} className="ltr:rotate-180" aria-hidden /> {t('content.item.back')}
    </Link>
  )
  if (!c) return loading ? <LoadingBlock /> : <div className="pa flex flex-col gap-4">{back}<SectionCard><ErrorBlock onRetry={reload} /></SectionCard></div>
  return (
    <div className="pa flex flex-col gap-5">
      {back}
      <div className="admin-glass-strong min-w-0 p-4 sm:p-5">
        <PostPane card={c} canUpdate={canUpdate} onChanged={reload} onDecided={reload} />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <PostFile card={c} canUpdate={canUpdate} canDelete={can('partnerContent', 'delete')} onChanged={reload} />
          {c.partner ? <ProductsCard c={c} canUpdate={canUpdate} onChanged={reload} /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <AboutCard c={c} canUpdate={canUpdate} onChanged={reload} />
          <SectionCard title={t('content.item.history')}>
            {c.history.length === 0 ? <p className="text-sm text-primary-text/65">—</p> : (
              <ol className="flex flex-col gap-2">
                {[...c.history].reverse().map((h, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <StatusPill status={h.status} />
                    <span className="text-xs text-primary-text/65">{date(h.at, true)}</span>
                    {h.note ? <span className="text-primary-text/80">{h.note}</span> : null}
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  )
}

/** Its task, which can be changed, where it came from, and the team's rating. */
function AboutCard({ c, canUpdate, onChanged }: { c: ContentDetail; canUpdate: boolean; onChanged: () => void }) {
  const { t, date } = useCT()
  const { busy, run } = useAct(onChanged)
  const now = c.task.kind === 'none' ? 'none' : `${c.task.kind}:${c.task.item}`
  const options = [...c.tasks]
  if (c.task.kind !== 'none' && !options.some((x) => x.item === c.task.item)) options.unshift({ kind: c.task.kind, ref: c.task.ref ?? '', item: c.task.item ?? '', label: c.task.label ?? '—', formats: [c.format] })
  const move = (value: string) => {
    const to = options.find((o) => `${o.kind}:${o.item}` === value)
    void run('relink', () => updateContent(c._id, { task: to ? { kind: to.kind, ref: to.ref, item: to.item } : { kind: 'none' } }), t('content.toast.relinked'))
  }
  return (
    <SectionCard title={t('content.item.about')}>
      <dl className="grid gap-4 sm:grid-cols-2">
        <Fact label={t('content.item.came')}><SourcePill source={c.source} /></Fact>
        <Fact label={t('content.item.postedAt')}>{date(c.postedAt, true)}</Fact>
        {c.gone ? <Fact label={t('content.item.goneAt')}>{date(c.gone.at, true)}</Fact> : null}
        {c.format === 'reel' && c.status === 'approved' ? <Fact label={t('content.stars.label')}><Stars value={c.rating} disabled={busy !== null} onChange={canUpdate ? (stars) => void run('rate', () => rateContent(c._id, stars), t('content.toast.saved')) : undefined} /></Fact> : null}
      </dl>
      {canUpdate && c.partner ? (
        <label className="flex flex-col gap-1.5 text-xs text-primary-text/70">
          {t('content.item.task')}
          <select className={selectLikeClass} value={now} disabled={busy === 'relink'} onChange={(e) => move(e.target.value)}>
            <option value="none">{t('content.noTask')}</option>
            {options.map((o) => <option key={`${o.kind}:${o.item}`} value={`${o.kind}:${o.item}`}>{o.label}</option>)}
          </select>
        </label>
      ) : null}
    </SectionCard>
  )
}

/** The products in it, and what the partner sold of them since it was posted. */
function ProductsCard({ c, canUpdate, onChanged }: { c: ContentDetail; canUpdate: boolean; onChanged: () => void }) {
  const { t, ar, num, date } = useCT()
  const money = useMoneyFmt()
  const { can } = useAdminPermissions()
  const { busy, run } = useAct(onChanged)
  const [adding, setAdding] = useState(false)
  const { products, sold, since, chosen } = c.about
  const ids = products.map((p) => p._id)
  const save = (next: string[] | null) => run('products', () => updateContent(c._id, { products: next }), t('content.toast.saved')).then((ok) => ok && setAdding(false))
  return (
    <SectionCard
      title={t('content.item.products')}
      subtitle={!products.length ? t('content.item.noProducts') : sold ? t('content.item.sold', { count: sold.orders, n: num(sold.orders), units: num(sold.units), d: date(since) }) + (sold.sales !== undefined ? ` · ${money(sold.sales)}` : '') : undefined}
      actions={canUpdate && can('partners', 'read') ? <AdminButton size="sm" variant="secondary" aria-expanded={adding} onClick={() => setAdding((v) => !v)}>{t(adding ? 'common.close' : 'content.item.addProduct')}</AdminButton> : undefined}
    >
      {products.length > 0 && (
        <ul className="flex flex-col gap-2">
          {products.map((p) => (
            <li key={p._id} className="flex items-center gap-3 text-sm text-primary-text">
              <ProductThumb src={p.image} />
              <span className="min-w-0 flex-1">{ar ? p.nameAr || p.nameEn : p.nameEn || p.nameAr}</span>
              {canUpdate && <AdminButton size="sm" variant="ghost" disabled={busy !== null} aria-label={t('content.item.removeProduct', { name: ar ? p.nameAr : p.nameEn })} onClick={() => void save(ids.filter((x) => x !== p._id))}><X size={15} aria-hidden /></AdminButton>}
            </li>
          ))}
        </ul>
      )}
      {adding && <ProductPicker exclude={ids} disabled={busy !== null} onPick={(p) => void save([...ids, p._id])} />}
      {canUpdate && chosen && c.task.kind !== 'none' && <AdminButton size="sm" variant="ghost" className="self-start" disabled={busy !== null} onClick={() => void save(null)}>{t('content.item.taskProducts')}</AdminButton>}
    </SectionCard>
  )
}
