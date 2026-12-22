// One product in the knowledge center: what it is, its ingredients, questions, pictures and ready texts.
import { AlertTriangle, Check, Clock, FlaskConical, MessageSquareQuote, X } from 'lucide-react'
import { type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { cn } from '../../../lib/cn'
import type { BiLine, KnowledgeProductPage } from '../../../types/partnerKnowledge'
import { egp } from '../../../utils/partnerDash'
import { inLang, productLabel } from '../../../utils/partnerKnowledge'
import { resolveProductImageUrl } from '../../../utils/productImage'
import { Empty } from '../ui'
import { Gallery, Questions, Templates } from './parts'

const TABS = ['know', 'ingredients', 'faqs', 'media', 'templates'] as const

export function KnowledgeProductView({ data }: { data: KnowledgeProductPage }) {
  const { t, i18n } = useTranslation('hub')
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((x) => x === params.get('tab')) ?? 'know'
  const { product, guide } = data
  const lang = i18n.language
  const counts: Partial<Record<(typeof TABS)[number], number>> = { faqs: data.faqs.length, media: data.media.length, templates: data.templates.length }
  const list = (has: number, node: ReactNode) => (has ? node : <Empty icon={FlaskConical} title={t('know.noneHere')} />)
  return (
    <>
      <section className="kn-top">
        <span className="img"><img src={resolveProductImageUrl(product.image, 640)} alt={productLabel(lang, product)} /></span>
        <div className="min-w-0">
          <h2>{inLang(lang, guide.taglineAr, guide.taglineEn)}</h2>
          <p className="sum">{inLang(lang, guide.summaryAr, guide.summaryEn)}</p>
          <p className="price">{egp(t, product.salePrice ?? product.price)}{product.salePrice != null ? <s>{egp(t, product.price)}</s> : null}</p>
        </div>
      </section>
      <div className="pp-tabs kn-tabs" role="group" aria-label={t('know.show')}>
        {TABS.map((x) => (
          <button key={x} type="button" aria-pressed={tab === x} onClick={() => setParams(x === 'know' ? {} : { tab: x }, { replace: true })}>
            {t(`know.ptab.${x}`)}{counts[x] ? <span className="n">{counts[x]}</span> : null}
          </button>
        ))}
      </div>
      {tab === 'know' ? <About data={data} />
        : tab === 'ingredients' ? <Ingredients data={data} />
          : tab === 'faqs' ? list(data.faqs.length, <Questions entries={data.faqs} />)
            : tab === 'media' ? list(data.media.length, <Gallery items={data.media} />)
              : list(data.templates.length, <Templates entries={data.templates} />)}
    </>
  )
}

function Marks({ lines, tone }: { lines: BiLine[]; tone: 'yes' | 'no' }) {
  const { i18n } = useTranslation('hub')
  const Icon = tone === 'yes' ? Check : X
  return (
    <ul className={cn('kn-marks', tone)}>
      {lines.map((x, i) => <li key={i}><span className="i"><Icon size={13} strokeWidth={2.6} aria-hidden /></span><span>{inLang(i18n.language, x.ar, x.en)}</span></li>)}
    </ul>
  )
}

function About({ data: { guide } }: { data: KnowledgeProductPage }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const routine = inLang(lang, guide.routineAr, guide.routineEn)
  const card = (title: string, lines: BiLine[], tone: 'yes' | 'no') => (lines.length ? <section className="pp-card"><h3 className="pp-h2 mb-3">{title}</h3><Marks lines={lines} tone={tone} /></section> : null)
  return (
    <div className="kn-about">
      {card(t('know.forWho'), guide.forWho, 'yes')}
      {card(t('know.notFor'), guide.notFor, 'no')}
      {guide.steps.length ? (
        <section className="pp-card wide">
          <h3 className="pp-h2 mb-3">{t('know.howTo')}</h3>
          <ol className="kn-steps">{guide.steps.map((s, i) => <li key={i}><span className="n">{i + 1}</span><span>{inLang(lang, s.ar, s.en)}</span></li>)}</ol>
          {routine ? <p className="kn-routine"><Clock size={18} strokeWidth={1.8} aria-hidden /><span><b>{t('know.routine')}</b> {routine}</span></p> : null}
        </section>
      ) : null}
      {guide.cautions.length ? (
        <section className="kn-caution wide">
          <h3 className="pp-h2"><AlertTriangle size={18} strokeWidth={1.9} aria-hidden />{t('know.cautions')}</h3>
          <ul>{guide.cautions.map((x, i) => <li key={i}>{inLang(lang, x.ar, x.en)}</li>)}</ul>
        </section>
      ) : null}
      {guide.say.length || guide.dontSay.length ? (
        <section className="pp-card wide">
          <h3 className="pp-h2 mb-3 flex items-center gap-2"><MessageSquareQuote size={18} strokeWidth={1.8} aria-hidden className="text-[var(--pp-link)]" />{t('know.talk')}</h3>
          <div className="grid gap-5 md:grid-cols-2">
            {guide.say.length ? <div><b className="mb-2 block font-semibold text-[var(--pp-ok)]">{t('know.say')}</b><Marks lines={guide.say} tone="yes" /></div> : null}
            {guide.dontSay.length ? <div><b className="mb-2 block font-semibold text-[var(--pp-no)]">{t('know.dontSay')}</b><Marks lines={guide.dontSay} tone="no" /></div> : null}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function Ingredients({ data: { guide, product } }: { data: KnowledgeProductPage }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const full = inLang(lang, product.compositionAr, product.compositionEn)
  return (
    <>
      <ul className="kn-ings">
        {guide.ingredients.map((x, i) => {
          const name = inLang(lang, x.nameAr, x.nameEn)
          return (
            <li key={i} className="pp-card">
              <b>{name}</b>
              {x.nameEn && x.nameEn !== name ? <span className="en" dir="ltr">{x.nameEn}</span> : null}
              <p>{inLang(lang, x.textAr, x.textEn)}</p>
            </li>
          )
        })}
      </ul>
      {full ? (
        <details className="pp-card kn-full">
          <summary>{t('know.fullList')}</summary>
          <p dir="auto">{full}</p>
        </details>
      ) : null}
    </>
  )
}
