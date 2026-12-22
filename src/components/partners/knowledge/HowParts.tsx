// «How it works»: the cards of the systems, and one system's guide with pictures of the dashboard.
import '../../../styles/partners-help.css'
import { ArrowLeft, CircleAlert, Lightbulb } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { cn } from '../../../lib/cn'
import type { HowCard, HowGuide, HowStep } from '../../../types/partnerKnowledge'
import { howPicture, inLang } from '../../../utils/partnerKnowledge'
import { HOW_LOOK } from '../help/howTopics'
import { PLink } from '../ui'
import { useKnowledge } from './knowledgeContext'
import { Block, Questions, TeamTag } from './parts'

export function HowCards({ cards }: { cards: HowCard[] }) {
  const { t, i18n } = useTranslation('hub')
  const { base } = useKnowledge()
  const lang = i18n.language
  return (
    <ul className="kh-cards">
      {cards.map((c) => {
        const Icon = HOW_LOOK[c.topic].icon
        return (
          <li key={c.topic}>
            <Link to={`${base}/how/${c.topic}`} className="kh-card pp-plain">
              <span className="i"><Icon size={21} strokeWidth={1.8} aria-hidden /></span>
              <span className="t"><b>{inLang(lang, c.titleAr, c.titleEn)}</b><span className="pp-m">{inLang(lang, c.introAr, c.introEn)}</span></span>
              {c.visibility === 'team' ? <TeamTag visibility="team" /> : c.steps ? <span className="n">{t('know.how.steps', { count: c.steps })}</span> : null}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function Step({ step, index }: { step: HowStep; index: number }) {
  const { i18n } = useTranslation('hub')
  const lang = i18n.language
  const title = inLang(lang, step.titleAr, step.titleEn)
  const text = inLang(lang, step.textAr, step.textEn)
  const picture = lang.startsWith('en') ? step.imageEn ?? step.imageAr : step.imageAr ?? step.imageEn
  return (
    <li id={step.key || undefined} className={cn('kh-step', picture && 'pic')}>
      <div className="body">
        <span className="n" aria-hidden>{index + 1}</span>
        <div className="min-w-0">
          <h3>{title}</h3>
          {text ? <p>{text}</p> : null}
        </div>
      </div>
      {/* The width and height keep the place of a picture that is still coming, so a jump to a step lands on it. */}
      {picture ? <img src={howPicture(picture.url)} alt={title} loading="lazy" width={picture.width ?? undefined} height={picture.height ?? undefined} /> : null}
    </li>
  )
}

export function HowGuideView({ guide, others }: { guide: HowGuide; others: HowCard[] }) {
  const { t, i18n } = useTranslation('hub')
  const { reader } = useKnowledge()
  const { hash } = useLocation()
  const lang = i18n.language
  const look = HOW_LOOK[guide.topic]
  const Icon = look.icon
  const example = inLang(lang, guide.exampleAr, guide.exampleEn)

  // Opened from a «؟» on one part: go to that step and mark it.
  useEffect(() => {
    const step = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
    if (!step?.classList.contains('kh-step')) return
    const frame = window.requestAnimationFrame(() => step.scrollIntoView({ block: 'start' }))
    step.classList.add('here')
    return () => {
      window.cancelAnimationFrame(frame)
      step.classList.remove('here')
    }
  }, [hash, guide.topic])

  return (
    <>
      <section className="kh-top">
        <span className="i"><Icon size={26} strokeWidth={1.7} aria-hidden /></span>
        <p>{inLang(lang, guide.introAr, guide.introEn)}</p>
        {guide.visibility === 'team' ? <TeamTag visibility="team" /> : null}
        {reader === 'partner' ? <PLink kind="w" size="sm" icon={ArrowLeft} className="go" to={look.page}>{t('know.how.open', { name: t(`dash.${look.menu}`) })}</PLink> : null}
      </section>
      {guide.steps.length ? <ol className="kh-steps">{guide.steps.map((s, i) => <Step key={s.key || i} step={s} index={i} />)}</ol> : null}
      {example || guide.mistakes.length ? (
        <div className="kh-notes">
          {example ? <section className="kh-note ex"><h2><Lightbulb size={18} strokeWidth={1.9} aria-hidden />{t('know.how.example')}</h2><p>{example}</p></section> : null}
          {guide.mistakes.length ? (
            <section className="kh-note no">
              <h2><CircleAlert size={18} strokeWidth={1.9} aria-hidden />{t('know.how.mistakes')}</h2>
              <ul>{guide.mistakes.map((m, i) => <li key={i}>{inLang(lang, m.ar, m.en)}</li>)}</ul>
            </section>
          ) : null}
        </div>
      ) : null}
      {guide.questions.length ? <Block title={t('know.how.questions')}><Questions entries={guide.questions} /></Block> : null}
      {others.length ? <Block title={t('know.how.others')}><HowCards cards={others} /></Block> : null}
    </>
  )
}
