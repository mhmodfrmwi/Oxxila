// The dashboard's frame while its files or the partner's name and code are on their way: same places as the real one,
// so nothing jumps. Shown by the store's main bundle too, so it uses only partners-frame.css (part of index.css).
import { useTranslation } from 'react-i18next'
import { PartnersLogo } from './PartnersLogo'

const Box = ({ h }: { h: number }) => <div className="pp-sk" style={{ height: h }}><i /><i /><i /></div>
const Line = ({ w, h }: { w: number | string; h?: number }) => <span className="pp-skl" style={{ width: w, ...(h ? { height: h } : {}) }} />

export function PartnerLoading() {
  const { t } = useTranslation('hub')
  return (
    <div className="ppf" role="status" aria-busy="true" aria-label={t('loading')}>
      <div className="ppf-sb" aria-hidden>
        <div className="px-2 pb-6"><PartnersLogo /></div>
        {[58, 84, 70, 92, 66, 78, 88].map((w) => <div key={w} className="ppf-nv"><Line w={20} h={20} /><Line w={w} /></div>)}
      </div>
      <div className="ppf-mn" aria-hidden>
        <div className="ppf-tp">
          <PartnersLogo size="sm" />
          <span className="ms-auto flex items-center gap-2.5"><Line w={36} h={36} /><Line w={36} h={36} /></span>
        </div>
        <div className="ppf-bd">
          <Line w={210} h={26} />
          <Line w={140} />
          <Box h={112} />
          <Box h={208} />
          <Box h={104} />
          <div className="ppf-boxes"><Box h={280} /><Box h={280} /></div>
        </div>
      </div>
    </div>
  )
}
