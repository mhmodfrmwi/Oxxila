// The «؟» marks of the dashboard. Beside a page title: straight to that system's guide in the knowledge center.
// Beside one part: a short answer in place, with the way to the same point in the guide.
import '../../../styles/partners-help.css'
import { BookOpen } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { getKnowledgeHow } from '../../../api/partnerKnowledge'
import { partnerHowPath } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import type { HowTopic } from '../../../types/partnerKnowledge'
import { inLang } from '../../../utils/partnerKnowledge'
import { usePartner } from '../partnerContext'
import { PButton, PDialog, PLink, Skeleton } from '../ui'
import { useLoad } from '../useLoad'

/** The guide remembers the page it was opened from, for its way back. */
function useHere() {
  const { pathname, search } = useLocation()
  return { from: `${pathname}${search}` }
}

/** A «؟» shows only where the partner has a guide to open. */
function useHasGuide(topic: HowTopic | undefined) {
  const { shell } = usePartner()
  return Boolean(topic && !shell.suspended && shell.how?.includes(topic))
}

export function PageHint({ topic, title }: { topic?: HowTopic; title: string }) {
  const { t } = useTranslation('hub')
  const here = useHere()
  if (!useHasGuide(topic) || !topic) return null
  const label = t('help2.page', { name: title })
  return <Link to={partnerHowPath(topic)} state={here} data-pt="page-help" className="ph-q big" aria-label={label} title={label}><span aria-hidden>{t('help2.mark')}</span></Link>
}

/** `about` names the part for screen readers; `light` is for the coloured cards. */
export function Hint({ topic, step, about, light }: { topic: HowTopic; step: string; about: string; light?: boolean }) {
  const { t } = useTranslation('hub')
  const [open, setOpen] = useState(false)
  if (!useHasGuide(topic)) return null
  const label = t('help2.part', { name: about })
  return (
    <>
      <button type="button" className={cn('ph-q', light && 'light')} aria-label={label} title={label} aria-haspopup="dialog" onClick={() => setOpen(true)}><span aria-hidden>{t('help2.mark')}</span></button>
      {open ? <Answer topic={topic} step={step} about={about} onClose={() => setOpen(false)} /> : null}
    </>
  )
}

function Answer({ topic, step, about, onClose }: { topic: HowTopic; step: string; about: string; onClose: () => void }) {
  const { t, i18n } = useTranslation('hub')
  const lang = i18n.language
  const here = useHere()
  const { data, failed, reload } = useLoad(() => getKnowledgeHow('partner'), [], 'know:partner:how')
  const guide = data?.find((g) => g.topic === topic)
  // The team may have removed that step: the guide's own idea answers instead.
  const found = guide?.steps.find((s) => s.key === step)
  const title = found ? inLang(lang, found.titleAr, found.titleEn) : guide ? inLang(lang, guide.titleAr, guide.titleEn) : about
  return (
    <PDialog
      title={title}
      onClose={onClose}
      footer={guide ? <PLink icon={BookOpen} full to={partnerHowPath(topic, found?.key)} state={here}>{t('help2.more')}</PLink> : undefined}
    >
      {guide ? (
        <p className="ph-ans">{found ? inLang(lang, found.textAr, found.textEn) : inLang(lang, guide.introAr, guide.introEn)}</p>
      ) : failed || data ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3">{t('loadFailed')}<PButton kind="l" size="sm" onClick={reload}>{t('retry')}</PButton></div>
      ) : (
        <Skeleton className="h-16" />
      )}
    </PDialog>
  )
}
