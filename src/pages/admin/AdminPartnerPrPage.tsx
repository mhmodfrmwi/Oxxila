// src/pages/admin/AdminPartnerPrPage.tsx — PR products: a section for campaigns, pitch an idea, gifts and the store.
import { Boxes, Gift, Lightbulb, Megaphone, Search, Send } from 'lucide-react'
import { useState } from 'react'
import { getPrStock } from '../../api/partnerWork.admin'
import { useApi } from '../../components/admin/partners/hub/hooks'
import { AdminPageHeader, ErrorBlock, LoadingBlock, SectionCard } from '../../components/admin/partners/hub/kit'
import { useWork } from '../../components/admin/partners/work/helpers'
import { GiftCard, StoreList, UseCard, UseSection } from '../../components/admin/partners/work/PrSections'
import { BatchStatePill, CampaignStatePill } from '../../components/admin/partners/work/shared'
import { SendDialog } from '../../components/admin/partners/work/StockDialogs'
import { AdminButton } from '../../components/admin/ui/AdminButton'
import { adminInputClass } from '../../components/admin/ui/adminInputStyles'
import { EmptyState } from '../../components/admin/ui/EmptyState'
import { adminBatchPath, adminCampaignPath } from '../../config/routes'
import { useAdminPermissions } from '../../hooks/useAdminPermissions'
import { cn } from '../../lib/cn'
import type { ProductRef, StockUseLine } from '../../types/partnerWorkAdmin'

export function AdminPartnerPrPage() {
  const { t, pick, num } = useWork()
  const { can } = useAdminPermissions()
  const { data, error, loading, reload } = useApi((signal) => getPrStock({ signal }), [])
  const [send, setSend] = useState<{ open: boolean; product: ProductRef | null }>({ open: false, product: null })
  const [q, setQ] = useState('')
  const canCreate = can('partners', 'create')

  const needle = q.trim().toLowerCase()
  const has = (...texts: (string | undefined)[]) => !needle || texts.some((x) => x?.toLowerCase().includes(needle))
  const inLines = (lines: StockUseLine[]) => lines.flatMap((l) => [l.product.nameAr, l.product.nameEn])
  const campaigns = (data?.campaigns ?? []).filter((c) => has(c.titleAr, c.titleEn, ...inLines(c.lines)))
  const batches = (data?.batches ?? []).filter((b) => has(b.titleAr, b.titleEn, ...inLines(b.lines)))
  const gifts = (data?.gifts ?? []).filter((g) => has(g.partner.name, ...inLines(g.lines)))
  const products = (data?.products ?? []).filter((p) => has(p.product.nameAr, p.product.nameEn))
  const nothing = campaigns.length + batches.length + gifts.length + products.length === 0
  // While searching, only the sections that found something stay.
  const show = (rows: unknown[]) => !needle || rows.length > 0

  const sendButton = (
    <AdminButton onClick={() => setSend({ open: true, product: null })}><Send size={15} aria-hidden /> {t('work.pr.send')}</AdminButton>
  )

  return (
    <div className="pa flex flex-col gap-5">
      <AdminPageHeader title={t('work.pr.title')} subtitle={t('work.pr.subtitle')} actions={canCreate && sendButton} />

      {!data && loading && <LoadingBlock />}
      {!data && error && <SectionCard><ErrorBlock onRetry={reload} /></SectionCard>}

      {data && data.products.length === 0 && (
        <SectionCard>
          <EmptyState bare icon={<Boxes size={22} aria-hidden />} title={t('work.pr.empty')} description={t('work.pr.emptyHelp')} action={canCreate ? sendButton : undefined} />
        </SectionCard>
      )}

      {data && data.products.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="relative w-full sm:w-80">
              <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-primary-text/40" aria-hidden />
              <input type="search" className={cn(adminInputClass, 'ps-9')} value={q} placeholder={t('work.pr.search')} aria-label={t('work.pr.search')} onChange={(e) => setQ(e.target.value)} />
            </div>
            <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {(['reserved', 'sent', 'store'] as const).map((k) => (
                <div key={k} className="flex items-baseline gap-1.5">
                  <dt className="text-primary-text/60">{t(`work.pr.tile_${k}`)}</dt>
                  <dd className={cn('m-0 text-lg font-bold tabular-nums', k === 'store' ? 'text-support-success' : 'text-primary-text')}>{num(data.totals[k])}</dd>
                </div>
              ))}
            </dl>
          </div>

          {needle && nothing && <SectionCard><EmptyState bare compact title={t('work.pr.noMatch')} /></SectionCard>}

          {show(campaigns) && (
            <UseSection icon={Megaphone} tile="bg-violet-500/12 text-violet-500" title={t('work.pr.campaigns')} help={t('work.pr.campaignsHelp')} empty={t('work.pr.campaignsEmpty')} rows={campaigns} all={Boolean(needle)}>
              {(c) => <UseCard key={c._id} to={adminCampaignPath(c._id)} title={pick(c.titleAr, c.titleEn)} kind={t(`work.types.name_${c.kind}`)} status={<CampaignStatePill status={c.status} />} row={c} />}
            </UseSection>
          )}
          {show(batches) && (
            <UseSection icon={Lightbulb} tile="bg-support-warning/12 text-support-warning" title={t('work.pr.batches')} help={t('work.pr.batchesHelp')} empty={t('work.pr.batchesEmpty')} rows={batches} all={Boolean(needle)}>
              {(b) => <UseCard key={b._id} to={adminBatchPath(b._id)} title={pick(b.titleAr, b.titleEn)} status={<BatchStatePill status={b.status} />} row={b} />}
            </UseSection>
          )}
          {show(gifts) && (
            <UseSection icon={Gift} tile="bg-support-success/12 text-support-success" title={t('work.pr.gifts')} help={t('work.pr.giftsHelp')} empty={t('work.pr.giftsEmpty')} rows={gifts} all={Boolean(needle)}>
              {(g) => <GiftCard key={g._id} gift={g} />}
            </UseSection>
          )}
          {show(products) && <StoreList rows={products} onSend={canCreate ? (product) => setSend({ open: true, product }) : undefined} />}
        </>
      )}

      <SendDialog open={send.open} initialProduct={send.product} onClose={() => setSend((s) => ({ ...s, open: false }))} onDone={reload} />
    </div>
  )
}
