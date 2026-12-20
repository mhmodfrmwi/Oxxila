// The programme's logo: the Oxxila lockup with "Partners" set under the wordmark.
import { Link } from 'react-router-dom'
import mark from '../../assets/oxxila-logo-mark.svg'
import wordmark from '../../assets/Oxxila.svg'
import { cn } from '../../lib/cn'

/** `white` is for purple and photo surfaces; `sm` for phone bars. */
export function PartnersLogo({ to, white, size = 'md', className }: { to?: string; white?: boolean; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const logo = (
    <span dir="ltr" className={cn('pp-logo', size, white && 'white', className)}>
      <img src={mark} alt="" aria-hidden className="pp-logo-mark" />
      <span className="pp-logo-text">
        <img src={wordmark} alt="" aria-hidden />
        <span aria-hidden>Partners</span>
      </span>
    </span>
  )
  if (!to) return <span role="img" aria-label="Oxxila Partners" className="inline-flex">{logo}</span>
  return <Link to={to} aria-label="Oxxila Partners" className="pp-plain inline-flex rounded-lg no-underline">{logo}</Link>
}
