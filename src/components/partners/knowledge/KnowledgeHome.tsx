// The first page of the knowledge center: one search for everything, then products, questions, pictures and ready texts.
import { BookOpen, CircleHelp, Droplets, Handshake, Images, LayoutGrid, MessageCircle, Package, PenLine, Route, Search, ShieldCheck, Sparkles, Truck, Video, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { getKnowledge, getKnowledgeFaqs, getKnowledgeMedia, getKnowledgeTemplates, searchKnowledge } from '../../../api/partnerKnowledge'
import { KNOWLEDGE_SECTIONS, TEMPLATE_FORMATS, type KnowledgeOverview, type KnowledgeProduct, type KnowledgeSection, type TemplateFormat } from '../../../types/partnerKnowledge'
import { productLabel } from '../../../utils/partnerKnowledge'
import { Empty, Skeleton, WhatsAppLink } from '../ui'
import { useLoad } from '../useLoad'
import { LoadError } from '../workParts'
import { HowCards } from './HowParts'
import { openHow, useKnowledge } from './knowledgeContext'
import { Block, Gallery, Pill, ProductCards, Questions, Templates } from './parts'

const TABS = ['all', 'how', 'products', 'faqs', 'media', 'templates'] as const
type Tab = (typeof TABS)[number]
const TAB_ICONS = { all: LayoutGrid, how: Route, products: Package, faqs: CircleHelp, media: Images, templates: PenLine }
const SECTION_ICONS = { products: Sparkles, usage: Droplets, safety: ShieldCheck, orders: Truck, partnership: Handshake, content: Video }

export function KnowledgeHome() {
  const { t } = useTranslation('hub')
  const view = useKnowledge()
  const { reader } = view
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const tab = TABS.find((x) => x === params.get('show')) ?? 'all'
  const { data, failed, reload } = useLoad(() => getKnowledge(reader), [reader], `know:${reader}`)

  const [text, setText] = useState(query)
  const [seen, setSeen] = useState(query)
  // Back, forward or an example question changed the address: the box follows it.
  if (seen !== query) {
    setSeen(query)
    if (text.trim() !== query) setText(query)
  }
  const go = (next: { q?: string; show?: Tab }, replace = false) =>
    setParams((old) => {
      const p = new URLSearchParams()
      const q = (next.q ?? old.get('q') ?? '').trim()
      const show = next.show ?? (next.q == null ? old.get('show') : null)
      if (q) p.set('q', q)
      else if (show && show !== 'all') p.set('show', show)
      return p
    }, { replace })
  // Searches while typing, a moment after the last letter.
  useEffect(() => {
    const q = text.trim()
    if (q === query) return
    const timer = window.setTimeout(() => go({ q }, true), 300)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- follows what is typed, not the address it writes
  }, [text])

  const how = data ? openHow(view, data.how) : []
  const counts = data ? { ...data.counts, how: how.length } : null
  const tabs = TABS.filter((x) => x !== 'how' || how.length)
  const examples = t('know.examples', { returnObjects: true }) as string[]
  return (
    <>
      <section className="kn-hero">
        <BookOpen size={150} strokeWidth={0.9} aria-hidden className="deco" />
        <h2>{t('know.heroTitle')}</h2>
        <p>{t('know.heroText')}</p>
        <form data-pt="knowledge-search" role="search" onSubmit={(e) => { e.preventDefault(); go({ q: text }, true) }} className="kn-search">
          <Search size={20} strokeWidth={1.9} aria-hidden />
          <input type="search" value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder={t('know.placeholder')} aria-label={t('know.placeholder')} enterKeyHint="search" />
          {text ? <button type="button" aria-label={t('know.clear')} onClick={() => { setText(''); go({ q: '' }, true) }}><X size={18} strokeWidth={2} aria-hidden /></button> : null}
        </form>
        <div className="kn-ex"><span>{t('know.try')}</span>{examples.map((x) => <button key={x} type="button" onClick={() => go({ q: x })}>{x}</button>)}</div>
      </section>
      {query ? (
        <Results query={query} />
      ) : failed && !data ? (
        <LoadError onRetry={reload} />
      ) : !data || !counts ? (
        <><Skeleton className="h-11" /><Skeleton className="h-60" /><Skeleton className="h-52" /></>
      ) : (
        <>
          <div data-pt="knowledge-tabs" className="kn-pills" role="group" aria-label={t('know.show')}>
            {tabs.map((x) => <Pill key={x} on={tab === x} icon={TAB_ICONS[x]} count={x === 'all' ? undefined : counts[x]} onClick={() => go({ show: x })}>{t(`know.tab.${x}`)}</Pill>)}
          </div>
          {tab === 'all' ? <Everything data={{ ...data, how }} onShow={(show) => { go({ show }); window.scrollTo({ top: 0 }) }} />
            : tab === 'how' ? (how.length ? <HowCards cards={how} /> : <Nothing />)
            : tab === 'products' ? (data.products.length ? <ProductCards products={data.products} /> : <Nothing />)
              : tab === 'faqs' ? <AllQuestions />
                : tab === 'media' ? <AllMedia />
                  : <AllTemplates />}
        </>
      )}
    </>
  )
}

function Nothing() {
  const { t } = useTranslation('hub')
  return <Empty icon={BookOpen} title={t('know.emptyTitle')} text={t('know.emptyText')} />
}

function Everything({ data, onShow }: { data: KnowledgeOverview; onShow: (tab: Tab) => void }) {
  const { t } = useTranslation('hub')
  const more = (tab: Exclude<Tab, 'all' | 'how'>, shown: number) => (data.counts[tab] > shown ? { more: t('know.seeAll', { count: data.counts[tab] }), onMore: () => onShow(tab) } : {})
  if (!data.how.length && !Object.values(data.counts).some(Boolean)) return <Nothing />
  return (
    <div className="flex flex-col gap-7">
      {data.how.length ? <Block title={t('know.how.title')}><HowCards cards={data.how} /></Block> : null}
      {data.products.length ? <Block title={t('know.productsTitle')}><ProductCards products={data.products} row /></Block> : null}
      {data.faqs.length ? <Block title={t('know.faqsTitle')} {...more('faqs', data.faqs.length)}><Questions entries={data.faqs} showProduct /></Block> : null}
      {data.templates.length ? <Block title={t('know.templatesTitle')} {...more('templates', data.templates.length)}><Templates entries={data.templates} showProduct /></Block> : null}
      {data.media.length ? <Block title={t('know.mediaTitle')} {...more('media', data.media.length)}><Gallery items={data.media} showProduct /></Block> : null}
    </div>
  )
}

function Results({ query }: { query: string }) {
  const { t } = useTranslation('hub')
  const view = useKnowledge()
  const { reader } = view
  const { data, failed, reload } = useLoad((signal) => searchKnowledge(reader, query, signal), [reader, query])
  if (failed) return <LoadError onRetry={reload} />
  if (!data) return <><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" /></>
  const how = openHow(view, data.how)
  const total = how.length + data.faqs.length + data.products.length + data.media.length + data.templates.length
  if (!total) {
    return (
      <Empty icon={Search} title={t('know.noneTitle', { query })} text={t('know.noneText')}>
        {reader === 'partner' ? <WhatsAppLink className="pp-b l"><MessageCircle size={18} strokeWidth={1.7} aria-hidden />{t('know.askTeam')}</WhatsAppLink> : null}
      </Empty>
    )
  }
  return (
    <div className="flex flex-col gap-7" aria-live="polite">
      {how.length ? <Block title={t('know.tab.how')}><HowCards cards={how} /></Block> : null}
      {data.faqs.length ? <Block title={t('know.tab.faqs')}><Questions key={data.faqs[0]._id} entries={data.faqs} showProduct openFirst /></Block> : null}
      {data.products.length ? <Block title={t('know.tab.products')}><ProductCards products={data.products} row /></Block> : null}
      {data.media.length ? <Block title={t('know.tab.media')}><Gallery items={data.media} showProduct /></Block> : null}
      {data.templates.length ? <Block title={t('know.tab.templates')}><Templates entries={data.templates} showProduct /></Block> : null}
      {reader === 'partner' ? <p className="pp-m text-center">{t('know.notIt')} <WhatsAppLink className="font-semibold">{t('know.askTeam')}</WhatsAppLink></p> : null}
    </div>
  )
}

/** Loads a whole list and shows the usual wait, error and empty states around it. */
function useList<T>(name: string, load: Parameters<typeof useLoad<T[]>>[0]) {
  const { reader } = useKnowledge()
  const { data, failed, reload } = useLoad<T[]>(load, [reader], `know:${reader}:${name}`)
  const state = failed && !data ? <LoadError onRetry={reload} /> : !data ? <><Skeleton className="h-11" /><Skeleton className="h-72" /></> : data.length ? null : <Nothing />
  return { list: data ?? [], state }
}

function AllQuestions() {
  const { t } = useTranslation('hub')
  const { reader } = useKnowledge()
  const { list, state } = useList('faqs', () => getKnowledgeFaqs(reader))
  const [only, setOnly] = useState<KnowledgeSection | 'all'>('all')
  if (state) return state
  const sections = KNOWLEDGE_SECTIONS.map((key) => ({ key, entries: list.filter((e) => e.section === key) })).filter((s) => s.entries.length)
  return (
    <>
      <div className="kn-secs" role="group" aria-label={t('know.sections')}>
        <button type="button" aria-pressed={only === 'all'} onClick={() => setOnly('all')}><LayoutGrid size={19} strokeWidth={1.7} aria-hidden /><b>{t('know.allSections')}</b><span>{list.length}</span></button>
        {sections.map(({ key, entries }) => {
          const Icon = SECTION_ICONS[key]
          return <button key={key} type="button" aria-pressed={only === key} onClick={() => setOnly(key)}><Icon size={19} strokeWidth={1.7} aria-hidden /><b>{t(`know.section.${key}`)}</b><span>{entries.length}</span></button>
        })}
      </div>
      <div className="flex flex-col gap-7">
        {sections.filter((s) => only === 'all' || s.key === only).map(({ key, entries }) => (
          <Block key={key} title={t(`know.section.${key}`)}><Questions entries={entries} showProduct /></Block>
        ))}
      </div>
    </>
  )
}

/** The products a list talks about, for its filter; `brand` stands for the ones about no product. */
function useProductFilter<T extends { product: KnowledgeProduct | null }>(list: T[]) {
  const { t, i18n } = useTranslation('hub')
  const [only, setOnly] = useState('all')
  const products = useMemo(() => [...new Map(list.flatMap((x) => (x.product ? [[x.product._id, x.product] as const] : []))).values()], [list])
  const brand = list.some((x) => !x.product)
  const pills = products.length + (brand ? 1 : 0) > 1 ? (
    <div className="kn-pills small" role="group" aria-label={t('know.byProduct')}>
      <Pill on={only === 'all'} onClick={() => setOnly('all')}>{t('know.allProducts')}</Pill>
      {products.map((p) => <Pill key={p._id} on={only === p._id} onClick={() => setOnly(p._id)}><bdi>{productLabel(i18n.language, p)}</bdi></Pill>)}
      {brand ? <Pill on={only === 'brand'} onClick={() => setOnly('brand')}>{t('know.brand')}</Pill> : null}
    </div>
  ) : null
  return { pills, shown: list.filter((x) => only === 'all' || (x.product?._id ?? 'brand') === only) }
}

function AllMedia() {
  const { reader } = useKnowledge()
  const { list, state } = useList('media', () => getKnowledgeMedia(reader))
  const { pills, shown } = useProductFilter(list)
  return state ?? <>{pills}<Gallery items={shown} showProduct /></>
}

function AllTemplates() {
  const { t } = useTranslation('hub')
  const { reader } = useKnowledge()
  const { list, state } = useList('templates', () => getKnowledgeTemplates(reader))
  const { pills, shown } = useProductFilter(list)
  const [format, setFormat] = useState<TemplateFormat | 'all'>('all')
  if (state) return state
  const rows = shown.filter((x) => format === 'all' || x.format === format)
  return (
    <>
      <div className="pp-seg2 max-w-full self-start overflow-x-auto" role="group" aria-label={t('know.kind')}>
        {(['all', ...TEMPLATE_FORMATS] as const).map((f) => <button key={f} type="button" aria-pressed={format === f} onClick={() => setFormat(f)}>{t(f === 'all' ? 'know.tab.all' : `know.formats.${f}`)}</button>)}
      </div>
      {pills}
      {rows.length ? <Templates entries={rows} showProduct /> : <Empty icon={PenLine} title={t('know.noneHere')} />}
    </>
  )
}
