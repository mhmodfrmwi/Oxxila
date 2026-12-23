// The pieces of the knowledge center: product cards, questions, pictures and ready texts.
import '../../../styles/partners-knowledge.css'
import { BadgeCheck, ChevronDown, ChevronLeft, Clapperboard, Copy, Download, GalleryVerticalEnd, Image as ImageIcon, Lightbulb, Play, Sparkles, type LucideIcon } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { API_BASE_URL } from '../../../config/api'
import { cn } from '../../../lib/cn'
import type { KnowledgeEntry, KnowledgeMedia, KnowledgeProductCard, KnowledgeVisibility, TemplateFormat } from '../../../types/partnerKnowledge'
import { isStrip, inLang, pictureFile, picturePreview, productLabel, sizesOf, withCode, type PictureSize } from '../../../utils/partnerKnowledge'
import { resolveProductImageUrl } from '../../../utils/productImage'
import { PButton, PDialog, Tag } from '../ui'
import { useKnowledge } from './knowledgeContext'
import { useCopy } from './useCopy'

const FORMAT_ICONS: Record<TemplateFormat, LucideIcon> = { post: ImageIcon, reel: Clapperboard, story: GalleryVerticalEnd, idea: Lightbulb }

/** Only the team ever receives something marked «team only». */
export function TeamTag({ visibility }: { visibility: KnowledgeVisibility }) {
  const { t } = useTranslation('hub')
  return visibility === 'team' ? <Tag tone="wa">{t('know.teamOnly')}</Tag> : null
}

/** A round filter button; a row of them scrolls sideways on a phone. */
export function Pill({ on, onClick, icon: Icon, count, children }: { on: boolean; onClick: () => void; icon?: LucideIcon; count?: number; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="kn-pill">
      {Icon ? <Icon size={16} strokeWidth={1.8} aria-hidden /> : null}
      {children}
      {count != null ? <span className="n">{count}</span> : null}
    </button>
  )
}

export function Block({ title, more, onMore, children }: { title: string; more?: string; onMore?: () => void; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="pp-h2">{title}</h2>
        {onMore ? <button type="button" className="kn-more" onClick={onMore}>{more}<ChevronLeft size={15} strokeWidth={2} aria-hidden className="ltr:-scale-x-100" /></button> : null}
      </div>
      {children}
    </section>
  )
}

export function ProductCards({ products, row }: { products: KnowledgeProductCard[]; row?: boolean }) {
  const { i18n } = useTranslation('hub')
  const { base } = useKnowledge()
  const lang = i18n.language
  return (
    <ul className={cn('kn-products', row && 'row')}>
      {products.map((p) => (
        <li key={p._id}>
          <Link to={`${base}/products/${p.slug}`} className="kn-product pp-plain">
            <span className="img"><img src={resolveProductImageUrl(p.image, 480)} alt="" loading="lazy" /></span>
            <span className="txt">
              <b dir="auto">{productLabel(lang, p)}</b>
              <span className="pp-m">{inLang(lang, p.taglineAr, p.taglineEn)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** One question; the answer opens under it. */
function Question({ entry, showProduct, open: first }: { entry: KnowledgeEntry; showProduct?: boolean; open?: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const { base } = useKnowledge()
  const copy = useCopy()
  const [open, setOpen] = useState(Boolean(first))
  const id = useId()
  const answer = inLang(i18n.language, entry.bodyAr, entry.bodyEn)
  return (
    <li className={cn('kn-q', open && 'open')}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span className="min-w-0 flex-1">
            {inLang(i18n.language, entry.titleAr, entry.titleEn)}
            {showProduct && entry.product ? <span className="about">{productLabel(i18n.language, entry.product)}</span> : null}
          </span>
          <TeamTag visibility={entry.visibility} />
          <span className="chev"><ChevronDown size={17} strokeWidth={2} aria-hidden /></span>
        </button>
      </h3>
      <div id={id} hidden={!open} className="ans">
        <p>{answer}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          <button type="button" className="kn-act" onClick={() => void copy(answer, t('know.answerCopied'))}><Copy size={14} strokeWidth={1.9} aria-hidden />{t('know.copyAnswer')}</button>
          {showProduct && entry.product?.open ? <Link className="kn-act" to={`${base}/products/${entry.product.slug}`}><Sparkles size={14} strokeWidth={1.9} aria-hidden />{t('know.openProduct')}</Link> : null}
        </div>
      </div>
    </li>
  )
}

export function Questions({ entries, showProduct, openFirst }: { entries: KnowledgeEntry[]; showProduct?: boolean; openFirst?: boolean }) {
  return <ul className="kn-qs">{entries.map((e, i) => <Question key={e._id} entry={e} showProduct={showProduct} open={openFirst && i === 0} />)}</ul>
}

/** The text of a ready post, with the place of the code marked. */
function CodeText({ text }: { text: string }) {
  const { code } = useKnowledge()
  return <>{text.split(/(\{(?:الكود|code)\})/g).map((part, i) => (i % 2 ? <mark key={i}><bdi dir={code ? 'ltr' : undefined}>{code ?? part}</bdi></mark> : part))}</>
}

function Template({ entry, showProduct }: { entry: KnowledgeEntry; showProduct?: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const { code } = useKnowledge()
  const copy = useCopy()
  const [open, setOpen] = useState(false)
  const lang = i18n.language
  const text = inLang(lang, entry.bodyAr, entry.bodyEn)
  const format = entry.format ?? 'post'
  const Icon = FORMAT_ICONS[format]
  const long = text.length > 220 || text.split('\n').length > 6
  return (
    <li className={cn('kn-tpl', format)}>
      <div className="flex items-center gap-2">
        <span className="kn-fmt"><Icon size={14} strokeWidth={1.9} aria-hidden />{t(`know.format.${format}`)}</span>
        <TeamTag visibility={entry.visibility} />
        {showProduct && entry.product ? <span dir="auto" className="pp-m ms-auto min-w-0 truncate text-[12.5px]">{productLabel(lang, entry.product)}</span> : null}
      </div>
      <h3>{inLang(lang, entry.titleAr, entry.titleEn)}</h3>
      <p className={cn('body', !open && 'cut')}><CodeText text={text} /></p>
      <div className="mt-auto flex items-center gap-2 pt-1">
        <PButton kind="l" size="sm" icon={Copy} onClick={() => void copy(withCode(text, code), t(code && text !== withCode(text, code) ? 'know.textCopiedCode' : 'know.textCopied'))}>{t('know.copyText')}</PButton>
        {long ? <PButton kind="g" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>{t(open ? 'know.less' : 'know.readAll')}</PButton> : null}
      </div>
    </li>
  )
}

export function Templates({ entries, showProduct }: { entries: KnowledgeEntry[]; showProduct?: boolean }) {
  return <ul className="kn-tpls">{entries.map((e) => <Template key={e._id} entry={e} showProduct={showProduct} />)}</ul>
}

export function Gallery({ items, showProduct }: { items: KnowledgeMedia[]; showProduct?: boolean }) {
  const { t, i18n } = useTranslation('hub')
  const [open, setOpen] = useState<KnowledgeMedia | null>(null)
  const lang = i18n.language
  return (
    <>
      <ul className="kn-gal">
        {items.map((m) => (
          <li key={m._id}>
            <button type="button" onClick={() => setOpen(m)} aria-label={t(m.video ? 'know.openVideo' : 'know.openPicture', { name: [inLang(lang, m.titleAr, m.titleEn), m.product ? productLabel(lang, m.product) : ''].filter(Boolean).join(' · ') })}>
              <span className="img">
                {!m.video ? <img src={picturePreview(m, 'original', 480)} alt="" loading="lazy" className={isStrip(m) ? 'strip' : undefined} />
                  : m.video.poster ? <img src={`${API_BASE_URL}${m.video.poster}`} alt="" loading="lazy" />
                  : <video src={`${API_BASE_URL}${m.video.url}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden />}
                <span className="dl">{m.video ? <Play size={16} fill="currentColor" aria-hidden /> : <Download size={16} strokeWidth={1.9} aria-hidden />}</span>
              </span>
              <span className="cap">
                <b>{inLang(lang, m.titleAr, m.titleEn)}</b>
                {showProduct ? <span className="pp-m" dir="auto">{m.product ? productLabel(lang, m.product) : t('know.brand')}</span> : null}
                <TeamTag visibility={m.visibility} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open?.video ? <VideoDialog media={open} video={open.video} onClose={() => setOpen(null)} /> : open ? <PictureDialog media={open} onClose={() => setOpen(null)} /> : null}
    </>
  )
}

/** Watch it, save it. */
function VideoDialog({ media, video, onClose }: { media: KnowledgeMedia; video: NonNullable<KnowledgeMedia['video']>; onClose: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const src = `${API_BASE_URL}${video.url}`
  return (
    <PDialog wide title={inLang(lang, media.titleAr, media.titleEn)} lead={media.product ? <span dir="auto">{productLabel(lang, media.product)}</span> : t('know.brand')} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <video src={src} poster={video.poster ? `${API_BASE_URL}${video.poster}` : undefined} controls autoPlay playsInline className="max-h-[60dvh] w-full rounded-xl bg-black object-contain" />
        <a className="pp-b p" href={`${src}&download=1`} download><Download size={18} strokeWidth={1.8} aria-hidden />{t('know.downloadVideo')}</a>
      </div>
    </PDialog>
  )
}

/** Pick the size, see it, save it. */
function PictureDialog({ media, onClose }: { media: KnowledgeMedia; onClose: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const sizes = sizesOf(media)
  const [size, setSize] = useState<PictureSize>(sizes[0])
  const lang = i18n.language
  return (
    <PDialog wide title={inLang(lang, media.titleAr, media.titleEn)} lead={media.product ? <span dir="auto">{productLabel(lang, media.product)}</span> : t('know.brand')} onClose={onClose}>
      <div className="kn-pic">
        <div className="stage"><img key={size} src={picturePreview(media, size, 800)} alt={inLang(lang, media.titleAr, media.titleEn)} /></div>
        <div className="flex min-w-0 flex-col gap-2">
          <div role="group" aria-label={t('know.pickSize')} className="flex flex-col gap-2">
            {sizes.map((s) => (
              <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className="kn-size">
                <span className={cn('shape', s)} aria-hidden />
                <span className="min-w-0 flex-1">
                  <b>{t(`know.size.${s}`)}</b>
                  <span className="pp-m">{s === 'original' && media.width ? <bdi dir="ltr">{media.width}×{media.height}</bdi> : t(`know.sizeFor.${s}`)}</span>
                </span>
                {size === s ? <BadgeCheck size={18} strokeWidth={1.9} aria-hidden /> : null}
              </button>
            ))}
          </div>
          <a className="pp-b p mt-1" href={pictureFile(media, size)} download target={sizes.length === 1 ? '_blank' : undefined} rel="noopener noreferrer"><Download size={18} strokeWidth={1.8} aria-hidden />{t('know.download')}</a>
        </div>
      </div>
    </PDialog>
  )
}
