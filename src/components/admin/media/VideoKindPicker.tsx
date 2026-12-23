import { useTranslation } from 'react-i18next'
import type { ProductVideoKind } from '../../../types/mediaLibrary'
import { Segmented } from '../partners/hub/kit'

export function VideoKindPicker({ value, onChange }: { value: ProductVideoKind; onChange: (value: ProductVideoKind) => void }) {
  const { t } = useTranslation()
  return (
    <Segmented<ProductVideoKind>
      value={value}
      onChange={onChange}
      label={t('admin.media.kind.label')}
      options={[
        { value: 'ugc', label: t('admin.media.kind.ugc') },
        { value: 'promo', label: t('admin.media.kind.promo') },
      ]}
    />
  )
}
