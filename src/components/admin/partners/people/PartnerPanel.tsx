// A partner's story in one challenge or campaign, beside the page.
import { Send, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { adminPartnerPath } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { PanelPartner } from '../../../../types/partnerAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { adminButtonClasses } from '../../ui/adminButtonStyles'
import { Drawer } from '../../ui/Drawer'
import { tierLabel, useDateFmt, useMoneyFmt, usePT } from '../hub/hooks'
import { ErrorBlock, LoadingBlock } from '../hub/kit'
import { useMessage } from './hooks'
import { Face } from './shared'

export interface PanelFact {
  label: string
  value: ReactNode
}

interface PanelProps {
  open: boolean
  onClose: () => void
  /** Known from the list before the rest arrives. */
  name: string
  partner?: PanelPartner
  failed: boolean
  onRetry: () => void
  /** Where they stand now, and in what. */
  now: { label: string; value: ReactNode; tone?: 'success' | 'quiet' }
  facts: PanelFact[]
  children?: ReactNode
}

export function PartnerPanel({ open, onClose, name, partner: p, failed, onRetry, now, facts, children }: PanelProps) {
  const { t, i18n } = usePT()
  const money = useMoneyFmt()
  const date = useDateFmt()
  const message = useMessage()
  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="customer"
      title={p?.name ?? name}
      description={p ? [p.code, tierLabel(p.tier, i18n.language), p.since ? t('people.since', { d: date(p.since) }) : ''].filter(Boolean).join(' · ') : undefined}
      footer={
        p && (
          <div className="flex gap-2.5 [&>*]:flex-1">
            <Link to={adminPartnerPath(p._id)} className={adminButtonClasses({})}><UserRound size={15} aria-hidden /> {t('people.profile')}</Link>
            {message && <AdminButton variant="secondary" onClick={() => message([{ partner: p._id, name: p.name, code: p.code }])}><Send size={15} className="rtl:-scale-x-100" aria-hidden /> {t('people.messageOne')}</AdminButton>}
          </div>
        )
      }
    >
      {!p ? (
        failed ? <ErrorBlock onRetry={onRetry} /> : <LoadingBlock />
      ) : (
        <div className="flex flex-col gap-6">
          <div className={cn('flex items-center gap-3.5 rounded-2xl p-4', now.tone === 'success' ? 'bg-support-success/10' : now.tone === 'quiet' ? 'bg-primary-text/[0.05]' : 'bg-accent/10')}>
            <Face name={p.name} src={p.avatar} size="lg" />
            <div className="min-w-0">
              <p className="text-xs text-primary-text/70">{now.label}</p>
              <p className={cn('text-lg font-bold', now.tone === 'success' ? 'text-support-success' : 'text-primary-text')}>{now.value}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-2.5">
            {[...facts, { label: t('people.monthSales'), value: money(p.monthSales) }].map((f) => (
              <div key={f.label} className="flex min-w-0 flex-col-reverse justify-end rounded-xl bg-primary-text/[0.04] px-3.5 py-3">
                <dd className="text-base font-bold tabular-nums text-primary-text">{f.value}</dd>
                <dt className="text-xs text-primary-text/70">{f.label}</dt>
              </div>
            ))}
          </dl>
          {children}
        </div>
      )}
    </Drawer>
  )
}

/** A titled list inside the panel. */
export function PanelList({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="pb-1 text-sm font-bold text-primary-text">{title}</h3>
      <ul className="divide-y divide-primary-text/[0.08]">{children}</ul>
    </section>
  )
}
