// The dashboard's frame while its files or the partner's name and code are on their way: same places as the real one,
// so nothing jumps. Shown by the store's main bundle too, so it uses only partners-frame.css (part of index.css).
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/cn'
import { PartnersLogo } from './PartnersLogo'
import { isSidebarSlim } from './sidebarSlim'

const Box = ({ h }: { h: number }) => <div className="pp-sk" style={{ height: h }}><i /><i /><i /></div>
const Line = ({ w, h }: { w: number | string; h?: number }) => <span className="pp-skl" style={{ width: w, ...(h ? { height: h } : {}) }} />

export function PartnerLoading() {
  const { t } = useTranslation('hub')
  const slim = isSidebarSlim()
  return (
    <div className="ppf" role="status" aria-busy="true" aria-label={t('loading')}>
      <div className={cn('ppf-sb', slim && 'slim')} aria-hidden>
        <div className="ppf-sb-top">{slim ? <Line w={22} h={22} /> : <PartnersLogo />}</div>
        {[58, 84, 70, 92, 66, 78, 88].map((w) => <div key={w} className="ppf-nv"><Line w={20} h={20} />{slim ? null : <Line w={w} />}</div>)}
      </div>
      <div className="ppf-mn" aria-hidden>
        <div className="ppf-tp">
          <PartnersLogo size="sm" />
          <Line w={150} h={24} />
          <span className="ms-auto flex items-center gap-2.5"><Line w={36} h={36} /><Line w={36} h={36} /></span>
        </div>
        <div className="ppf-bd">
          <Box h={290} />
          <Box h={132} />
          <div className="ppf-boxes"><Box h={280} /><Box h={280} /></div>
        </div>
      </div>
    </div>
  )
}
