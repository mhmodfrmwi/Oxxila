// The guided tour of the dashboard: the main one on the home page, then a short one the first time each page is opened.
import '../../../styles/partners-tour.css'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { savePartnerTours } from '../../../api/partnerHub'
import { PARTNERS_APP_PATH } from '../../../config/routes'
import { cn } from '../../../lib/cn'
import { usePartner } from '../partnerContext'
import { PButton } from '../ui'
import { cardWidth, place, WIDE, type Placed } from './place'
import { ABOUT, findPart, PAGE_TOURS, TOUR_IDS, TOURS, type TourId, type TourStep } from './steps'

const LOOK_EVERY_MS = 300
/** A page with nothing to point at (empty, or closed) has this many looks to fill up, then gets one card about itself. */
const EMPTY_AFTER = 4
/** A page that has not settled by then gets its tour another time. */
const GIVE_UP_MS = 20_000
/** Still loading, or something else is open and goes first. */
const NOT_YET = '.pp-bd .pp-sk, .pp-bd .pp-skl, .pp-scr, .pp-pop'

export function PartnerTour() {
  const { shell, fresh, update } = usePartner()
  const path = useLocation().pathname.replace(/\/+$/, '')
  const [run, setRun] = useState<{ tour: TourId; steps: TourStep[]; path: string } | null>(null)

  const seen = shell.tours
  const own = path === PARTNERS_APP_PATH ? 'main' : PAGE_TOURS[path]
  // The short ones wait for the main one. `fresh`: what this device remembers may be older than what they saw elsewhere.
  const due = fresh && seen && !shell.suspended && own && !seen.includes(own) && (own === 'main' || seen.includes('main')) ? own : null

  // Left the page in the middle (the back button).
  if (run && run.path !== path) setRun(null)

  const markSeen = useCallback((done: readonly TourId[]) => {
    update({ tours: [...new Set([...(seen ?? []), ...done])] })
    void savePartnerTours(done).catch(() => {})
  }, [seen, update])

  useEffect(() => {
    if (!due || run) return
    let ready = 0
    let empty = 0
    const since = Date.now()
    const timer = window.setInterval(() => {
      if (Date.now() - since > GIVE_UP_MS) return window.clearInterval(timer)
      const loaded = !document.querySelector(NOT_YET) && Boolean(document.querySelector('.pp-head h1'))
      const steps = loaded ? TOURS[due].filter((step) => !step.target || findPart(step)) : []
      const full = steps.some((step) => step.target)
      ready = full ? ready + 1 : 0
      empty = loaded && !full ? empty + 1 : 0
      // Twice in a row: the page has settled.
      if (ready < 2 && empty < EMPTY_AFTER) return
      window.clearInterval(timer)
      setRun({ tour: due, steps: full ? steps : [ABOUT], path })
      // Seen as soon as it shows: a refresh or a tap on another page must not start it over.
      markSeen([due])
    }, LOOK_EVERY_MS)
    return () => window.clearInterval(timer)
  }, [due, markSeen, path, run])

  const finish = useCallback((skipped: boolean) => {
    if (!run) return
    setRun(null)
    // Whoever skips the main tour does not want the short ones either.
    if (skipped && run.tour === 'main') markSeen(TOUR_IDS)
  }, [markSeen, run])

  return run && run.path === path ? createPortal(<Steps tour={run.tour} steps={run.steps} onEnd={finish} />, document.body) : null
}

function Steps({ tour, steps, onEnd }: { tour: TourId; steps: TourStep[]; onEnd: (skipped: boolean) => void }) {
  const { t, i18n } = useTranslation('hub')
  const id = useId()
  const [at, setAt] = useState(0)
  const [placed, setPlaced] = useState<Placed | null>(null)
  const card = useRef<HTMLElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const step = steps[at]
  const last = at === steps.length - 1

  // Follows the part while the tour is on: pictures arriving, turning the phone, resizing the window.
  useLayoutEffect(() => {
    let frame = 0
    let shown = ''
    const root = document.documentElement
    const look = (cardHeight: number) => {
      const part = findPart(step)
      const box = part?.getBoundingClientRect()
      const bar = document.querySelector('.pp-btm')?.getBoundingClientRect()
      return place({
        part: box ? { top: box.top, left: box.left, width: box.width, height: box.height } : null,
        fixed: Boolean(part?.closest('.pp-btm, .pp-sb')),
        screen: { width: root.clientWidth, height: root.clientHeight },
        topBar: Math.max(0, document.querySelector('.pp-tp')?.getBoundingClientRect().bottom ?? 0),
        bottomBar: bar?.height ?? 0,
        cardHeight,
        rtl: root.dir === 'rtl',
      })
    }
    const follow = () => {
      frame = window.requestAnimationFrame(follow)
      const cardHeight = card.current?.offsetHeight ?? 0
      // Room under the last part of a page, so it can come up above the card.
      root.style.setProperty('--pp-tour-room', `${cardHeight + 24}px`)
      let next = look(cardHeight)
      const to = Math.max(0, Math.min(window.scrollY + next.scroll, root.scrollHeight - root.clientHeight))
      if (Math.abs(to - window.scrollY) > 1) {
        window.scrollTo({ top: to, behavior: 'instant' })
        next = look(cardHeight)
      }
      const now = JSON.stringify(next)
      if (now === shown) return
      shown = now
      setPlaced(next)
    }
    root.dataset.ppTour = ''
    // A menu item further down a short sidebar.
    const part = findPart(step)
    if (part?.closest('.pp-sb')) part.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    follow()
    return () => {
      window.cancelAnimationFrame(frame)
      delete root.dataset.ppTour
      root.style.removeProperty('--pp-tour-room')
    }
  }, [step])

  // Everything behind the tour waits: no clicks, no Tab, no scrolling.
  useEffect(() => {
    const app = document.getElementById('root')
    const before = document.activeElement as HTMLElement | null
    const node = layer.current
    const still = (event: WheelEvent) => {
      if (!card.current?.contains(event.target as Node)) event.preventDefault()
    }
    app?.setAttribute('inert', '')
    node?.addEventListener('wheel', still, { passive: false })
    return () => {
      app?.removeAttribute('inert')
      node?.removeEventListener('wheel', still)
      before?.focus?.({ preventScroll: true })
    }
  }, [])

  useEffect(() => card.current?.focus({ preventScroll: true }), [at])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') return onEnd(!last)
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
      const forward = (event.key === 'ArrowLeft') === (document.documentElement.dir === 'rtl')
      setAt((n) => Math.max(0, Math.min(steps.length - 1, n + (forward ? 1 : -1))))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [last, onEnd, steps.length])

  const screen = { width: document.documentElement.clientWidth, height: document.documentElement.clientHeight }
  const text = `tour.${tour}.${step.id}`
  // The welcome is not a step of its own.
  const counted = steps.filter((x) => x.target)
  const number = counted.indexOf(step) + 1
  const light = placed?.light
  return (
    <div ref={layer} className="pp pp-tour" lang={i18n.language}>
      {light ? <div aria-hidden className="pp-tour-light" style={{ ...light }} /> : <div aria-hidden className="pp-tour-dim" />}
      <section
        key={step.id}
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-d`}
        tabIndex={-1}
        className="pp-tour-card"
        style={{ width: placed?.card.width ?? cardWidth(screen), top: placed?.card.top, left: placed?.card.left, opacity: placed ? undefined : 0 }}
      >
        <div className="pp-tour-body">
          {number && counted.length > 1 ? <span className="pp-m pp-tour-n">{t('tour.at', { at: number, of: counted.length })}</span> : null}
          <h2 id={`${id}-t`}>{t(step.menu ? `dash.${step.menu}` : `${text}.title`)}</h2>
          <p id={`${id}-d`}>{t(step.phone && screen.width < WIDE ? `${text}.phone` : `${text}.text`)}</p>
        </div>
        <div className="pp-tour-foot">
          {last ? null : <PButton kind="g" className="pp-tour-skip" onClick={() => onEnd(true)}>{t('tour.skip')}</PButton>}
          <span className={cn('pp-tour-go', last && 'ms-auto')}>
            {at > 0 ? <PButton kind="l" onClick={() => setAt(at - 1)}>{t('tour.back')}</PButton> : null}
            <PButton onClick={() => (last ? onEnd(false) : setAt(at + 1))}>{t(last ? 'tour.done' : number ? 'tour.next' : 'tour.start')}</PButton>
          </span>
        </div>
      </section>
    </div>
  )
}
