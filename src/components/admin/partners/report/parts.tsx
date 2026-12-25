// Small pieces shared by the partner report cards.
import { useCT } from '../content/helpers'
import { useMoneyFmt } from '../hub/hooks'
import { Pill } from '../hub/kit'

/** «عائد 35%»: what each 100 paid brought back on top of itself. `label` where no column header says so. */
export function Roi({ value, label }: { value: number | null | undefined; label?: boolean }) {
  const { t } = useCT()
  if (value == null) return <span className="text-primary-text/60">—</span>
  return <Pill tone={value >= 0 ? 'success' : 'danger'}>{label && <span className="me-1">{t('report.roi')}</span>}<bdi dir="ltr" className="tabular-nums">{value}%</bdi></Pill>
}

/** An amount that may miss something: with nothing known it says so instead of showing zero. */
export function Known({ value, partial }: { value: number; partial?: boolean }) {
  const { t } = useCT()
  const money = useMoneyFmt()
  if (!partial) return <>{money(value)}</>
  return <span className="text-support-warning">{value ? `${money(value)} · ` : ''}{t('report.partial')}</span>
}

/** A profit, or «غير مكتمل» when a cost behind it is not known. */
export function Net({ value }: { value: number | null | undefined }) {
  const { t } = useCT()
  const money = useMoneyFmt()
  if (value == null) return <Pill tone="warning">{t('report.incomplete')}</Pill>
  return <b className={value < 0 ? 'text-support-error' : 'text-primary-text'}><bdi>{money(value)}</bdi></b>
}
