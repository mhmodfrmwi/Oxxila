// src/pages/admin/AdminPartnerContentItemPage.tsx — one content: everything the team can see and do with it.
import { ArrowRight, ExternalLink, Film, Sparkles, Trash2, Upload, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { aiRead, askOriginal, deleteContent, getContent, getContentSettings, markFile, markGone, noFileNeeded, rateContent, updateContent } from '../../api/partnerContent.admin'
import { AdminPageHeader, ErrorBlock, Fact, LoadingBlock, Pill, SectionCard, Segmented, StatusBadge } from '../../components/admin/partners/hub/kit'
import { selectLikeClass, useApi, useMoneyFmt } from '../../components/admin/partners/hub/hooks'
import { ContentActions, TaskLine, WhoLine } from '../../components/admin/partners/content/ContentView'
import { useAct, useCT } from '../../components/admin/partners/content/helpers'
import { Countdown, DownloadButton, MediaThumb, SourcePill, StatsBox, StatusPill, UploadDialog } from '../../components/admin/partners/content/parts'
import { Stars } from '../../components/admin/partners/content/Stars'
import { ProductPicker } from '../../components/admin/partners/work/pickers'
import { ConfirmDialog, ProductThumb } from '../../components/admin/partners/work/shared'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { ADMIN_PARTNER_CONTENT_PATH } from '../../config/routes'
import type { ContentDetail } from '../../types/partnerContentAdmin'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'

export function AdminPartnerContentItemPage() {
  const { id = '' } = useParams()
  const { t, date } = useCT()
  const nav = useNavigate()
  const { can } = useAdminPermissions()
  const canUpdate = can('partnerContent', 'update')
  const canDelete = can('partnerContent', 'delete')
  const { data, loading, reload } = useApi((signal) => getContent(id, { signal }), [id])
  const settings = useApi((signal) => getContentSettings({ signal }), [])
  const { busy, run } = useAct(reload)
  const [dlg, setDlg] = useState<null | 'delete' | 'gone' | 'upload'>(null)
  const aiOn = Boolean(settings.data?.ai.enabled && settings.data.ai.available)

  const back = (
    <Link to={ADMIN_PARTNER_CONTENT_PATH} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
      <ArrowRight size={14} className="rtl:rotate-0 ltr:rotate-180" aria-hidden /> {t('content.item.back')}
    </Link>
  )
  if (!data && loading) return <LoadingBlock />
  if (!data) return <div className="flex flex-col gap-4">{back}<SectionCard><ErrorBlock onRetry={reload} /></SectionCard></div>
  const c = data
  const canFile = ['approved', 'in_review', 'changes'].includes(c.status)
  const taskValue = c.task.kind === 'none' ? 'none' : `${c.task.kind}:${c.task.item}`
  const relinkOptions = [...data.tasks]
  if (c.task.kind !== 'none' && !relinkOptions.some((x) => x.item === c.task.item)) {
    relinkOptions.unshift({ kind: c.task.kind, ref: c.task.ref ?? '', item: c.task.item ?? '', label: c.task.label ?? '—', format: c.format })
  }
  const fileState = c.file.state

  return (
    <div className="pa flex flex-col gap-5">
      {back}
      <AdminPageHeader
        title={`${t(`content.format.${c.format}`)} · ${c.partner?.name ?? t('content.ownerUnknown')}`}
        subtitle={t('content.item.sub', { date: date(c.createdAt, true) })}
        actions={<ContentActions card={c} canUpdate={canUpdate} onChanged={reload} wide />}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <SectionCard title={t('content.item.files')}>
          <div className="flex flex-col gap-4">
            {c.screenshot && (
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold text-primary-text/60">{t('content.item.screenshot')}</p>
                <MediaThumb file={c.screenshot} alt={t('content.shotAlt')} className="aspect-[3/4] w-full" fit="contain" />
                <DownloadButton file={c.screenshot} />
              </div>
            )}
            {c.storyFile && (
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold text-primary-text/60">{t('content.item.storyFile')}</p>
                <MediaThumb file={c.storyFile} alt={t('content.storyAlt')} className="aspect-[9/16] max-h-96 w-full" fit="contain" />
                <DownloadButton file={c.storyFile} />
              </div>
            )}
            {c.file.mediaFile && (
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold text-primary-text/60">{t('content.item.saved')}</p>
                {c.file.mediaFile.source && <p className="flex flex-wrap gap-1.5"><Pill tone={c.file.mediaFile.source === 'partner_upload' ? 'success' : 'neutral'}>{t(`content.item.src_${c.file.mediaFile.source}`)}</Pill>{c.file.mark && <Pill tone={c.file.mark === 'clean' ? 'success' : 'warning'}>{t(`content.item.mark_${c.file.mark}`)}</Pill>}</p>}
                <MediaThumb file={c.file.mediaFile} alt={t('content.savedAlt')} className="aspect-video w-full" fit="contain" />
                <DownloadButton file={c.file.mediaFile} />
              </div>
            )}
            {!c.screenshot && !c.storyFile && !c.file.mediaFile && <p className="text-sm text-primary-text/55">{t('content.item.noFiles')}</p>}
          </div>
        </SectionCard>

        <div className="flex min-w-0 flex-col gap-5">
          <SectionCard title={t('content.item.about')}>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={c.status} />
              <SourcePill source={c.source} />
              <Pill>{t(`content.platform.${c.platform}`)}</Pill>
              {c.format === 'story' && c.status !== 'approved' && <Countdown hours={c.hoursLeft} />}
              {c.late && <StatusBadge tone="danger">{t('content.late')}</StatusBadge>}
              {c.ai.status !== 'off' && <StatusBadge tone={c.ai.status === 'failed' ? 'danger' : 'neutral'}>{t(`content.ai.${c.ai.status}`)}</StatusBadge>}
            </div>
            <dl className="grid gap-4 sm:grid-cols-2">
              <Fact label={t('content.item.owner')}><WhoLine card={c} /></Fact>
              <Fact label={t('content.item.link')}>
                {c.url ? (
                  <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 text-accent hover:underline" dir="ltr"><span className="truncate">{c.url}</span><ExternalLink size={12} aria-hidden /></a>
                ) : '—'}
              </Fact>
              <Fact label={t('content.item.postedAt')}>{date(c.postedAt, true)}</Fact>
              {c.review?.note && <Fact label={t('content.item.note')}>{c.review.note}</Fact>}
              {c.gone && <Fact label={t('content.item.goneAt')}>{date(c.gone.at, true)}</Fact>}
            </dl>
            <div className="flex flex-col gap-1.5 border-t border-primary-text/10 pt-4">
              <span className="text-xs font-semibold text-primary-text/60">{t('content.item.task')}</span>
              <TaskLine card={c} />
              {canUpdate && c.partner && (
                <select
                  className={selectLikeClass}
                  aria-label={t('content.item.relink')}
                  value={taskValue}
                  disabled={busy === 'relink'}
                  onChange={(e) => {
                    const v = e.target.value
                    const body = v === 'none' ? { kind: 'none' as const } : (() => { const x = relinkOptions.find((o) => `${o.kind}:${o.item}` === v)!; return { kind: x.kind, ref: x.ref, item: x.item } })()
                    void run('relink', () => updateContent(c._id, { task: body }), t('content.toast.relinked'))
                  }}
                >
                  <option value="none">{t('content.noTask')}</option>
                  {relinkOptions.map((o) => <option key={`${o.kind}:${o.item}`} value={`${o.kind}:${o.item}`}>{o.label}</option>)}
                </select>
              )}
            </div>
          </SectionCard>

          {c.status !== 'owner_unknown' && (
            <SectionCard
              title={t('content.item.numbers')}
              actions={
                canUpdate && aiOn && c.screenshot ? (
                  <AdminButton size="sm" variant="secondary" loading={busy === 'ai'} onClick={() => void run('ai', () => aiRead(c._id), t('content.toast.aiRead'))}>
                    <Sparkles size={14} aria-hidden /> {t('content.item.aiRead')}
                  </AdminButton>
                ) : undefined
              }
            >
              <StatsBox hideTitle card={c} canEdit={canUpdate && !['rejected', 'gone'].includes(c.status)} onSaved={reload} />
              {c.format === 'reel' && c.status === 'approved' && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-primary-text/10 pt-3 text-sm text-primary-text">
                  <span>{t('content.stars.label')}</span>
                  <Stars value={c.rating} disabled={busy !== null} onChange={canUpdate ? (stars) => void run('rate', () => rateContent(c._id, stars), t('content.toast.saved')) : undefined} />
                </div>
              )}
            </SectionCard>
          )}

          {c.partner && <ProductsCard c={c} canUpdate={canUpdate} onChanged={reload} />}

          <SectionCard title={t('content.item.fileTitle')}>
            <p className="text-sm text-primary-text/70">{c.file.askedAt ? t('content.item.askedOn', { d: date(c.file.askedAt) }) : t(`content.item.fileState_${fileState}`)}</p>
            {canUpdate && fileState === 'saved' && (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-primary-text/70">{t('content.item.markTitle')}</span>
                <Segmented label={t('content.item.markTitle')} disabled={busy !== null} value={c.file.mark ?? 'none'} onChange={(v) => void run('mark', () => markFile(c._id, v === 'none' ? null : v), t('content.toast.saved'))} options={(['none', 'clean', 'watermark'] as const).map((value) => ({ value, label: t(`content.item.mark_${value}`) }))} />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {canUpdate && canFile && (
                <AdminButton size="sm" onClick={() => setDlg('upload')}><Upload size={14} aria-hidden /> {t('content.item.upload')}</AdminButton>
              )}
              {canUpdate && canFile && c.partner && c.format === 'reel' && !c.file.askedAt && c.file.mediaFile?.source !== 'partner_upload' && (
                <AdminButton size="sm" variant="secondary" loading={busy === 'ask'} onClick={() => void run('ask', () => askOriginal(c._id), t('content.toast.asked'))}><Film size={14} aria-hidden /> {t('content.item.askOriginal')}</AdminButton>
              )}
              {canUpdate && fileState === 'task' && (
                <AdminButton size="sm" variant="secondary" loading={busy === 'noFile'} onClick={() => void run('noFile', () => noFileNeeded(c._id), t('content.toast.saved'))}>{t('content.act.notNeeded')}</AdminButton>
              )}
              {canUpdate && ['approved', 'in_review'].includes(c.status) && (
                <AdminButton size="sm" variant="secondary" onClick={() => setDlg('gone')}>{t('content.act.gone')}</AdminButton>
              )}
              {canDelete && <AdminButton size="sm" variant="danger" onClick={() => setDlg('delete')}><Trash2 size={14} aria-hidden /> {t('content.act.delete')}</AdminButton>}
            </div>
          </SectionCard>

          <SectionCard title={t('content.item.history')}>
            {c.history.length === 0 ? (
              <p className="text-sm text-primary-text/55">—</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {[...c.history].reverse().map((h, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <StatusPill status={h.status} />
                    <span className="text-xs text-primary-text/55">{date(h.at, true)}</span>
                    {h.note && <span className="text-primary-text/80">{h.note}</span>}
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
        </div>
      </div>

      <UploadDialog open={dlg === 'upload'} contentId={c._id} title={t('content.item.upload')} onClose={() => setDlg(null)} onDone={reload} />
      <ConfirmDialog
        open={dlg === 'gone'}
        title={t('content.dlg.goneTitle')}
        lines={[t('content.dlg.gone1')]}
        confirmLabel={t('content.act.gone')}
        cancelLabel={t('common.cancel')}
        danger
        busy={busy === 'gone'}
        onClose={() => setDlg(null)}
        onConfirm={() => void run('gone', () => markGone(c._id), t('content.toast.gone')).then((ok) => ok && setDlg(null))}
      />
      <ConfirmDialog
        open={dlg === 'delete'}
        title={t('content.dlg.deleteTitle')}
        lines={[t('content.dlg.delete1'), t('content.dlg.delete2')]}
        confirmLabel={t('content.act.delete')}
        cancelLabel={t('common.cancel')}
        danger
        busy={busy === 'delete'}
        onClose={() => setDlg(null)}
        onConfirm={() => void run('delete', () => deleteContent(c._id), t('content.toast.deleted')).then((ok) => ok && nav(ADMIN_PARTNER_CONTENT_PATH))}
      />
    </div>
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
