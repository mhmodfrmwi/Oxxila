// Where the tour's card and its light go. Only numbers, so every screen size follows the same few rules:
// the card is always whole on screen, and never on top of the part it explains.

export interface Box { top: number; left: number; width: number; height: number }

interface Input {
  /** The part, as it is on screen now. */
  part: Box | null
  /** The part is in the sidebar or in the phone's bottom bar, which do not scroll with the page. */
  fixed: boolean
  screen: { width: number; height: number }
  /** The bottom edge of the top bar, and the height of the bottom bar (0 without one). */
  topBar: number
  bottomBar: number
  cardHeight: number
  rtl: boolean
}

export interface Placed {
  light: Box | null
  card: { top: number; left: number; width: number }
  /** How far the page has to scroll to bring the part into view. */
  scroll: number
}

/** From here up there is a sidebar and no bottom bar (Tailwind's `lg`). */
export const WIDE = 1024
/** A phone on its side: the card lies flat to leave room. */
export const SHORT = 480
const EDGE = 12
const GAP = 12
const PAD = 6

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

export function cardWidth({ width, height }: Input['screen']) {
  return Math.min(width - EDGE * 2, height < SHORT ? 680 : width < WIDE ? 440 : 340)
}

export function place({ part, fixed, screen, topBar, bottomBar, cardHeight, rtl }: Input): Placed {
  const width = cardWidth(screen)
  const middle = (screen.width - width) / 2
  const lowest = screen.height - bottomBar - EDGE - cardHeight
  if (!part) return { light: null, card: { top: Math.max(EDGE, (screen.height - cardHeight) / 2), left: middle, width }, scroll: 0 }

  const around: Box = { top: part.top - PAD, left: part.left - PAD, width: part.width + PAD * 2, height: part.height + PAD * 2 }
  const wide = screen.width >= WIDE

  if (fixed) {
    if (!wide) return { light: around, card: { top: lowest, left: middle, width }, scroll: 0 }
    const beside = rtl ? around.left - GAP - width : around.left + around.width + GAP
    return {
      light: around,
      card: { top: clamp(around.top + around.height / 2 - cardHeight / 2, EDGE, lowest), left: clamp(beside, EDGE, screen.width - width - EDGE), width },
      scroll: 0,
    }
  }

  // The page's part gets the space between the top bar and the card, which waits at the bottom.
  const top = topBar + PAD
  const room = lowest - GAP - top
  const start = around.height <= room ? top + (room - around.height) / 2 : top
  const from = Math.max(around.top, top)
  const to = Math.min(around.top + around.height, lowest - GAP)
  const left = Math.max(around.left, 2)
  const light: Box = { top: from, left, width: Math.min(around.left + around.width, screen.width - 2) - left, height: Math.max(0, to - from) }
  return {
    light,
    // On a computer the card follows the part instead of staying at the bottom.
    card: wide ? { top: clamp(to + GAP, EDGE, lowest), left: clamp(light.left + light.width / 2 - width / 2, EDGE, screen.width - width - EDGE), width } : { top: lowest, left: middle, width },
    scroll: around.top - start,
  }
}
