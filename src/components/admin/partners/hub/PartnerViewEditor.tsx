// One partner's template and per-tab choices ("what they see").
import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { setPartnerView } from '../../../../api/partnerAdmin'
import { useToast } from '../../../../context/ToastContext'
import { cn } from '../../../../lib/cn'
import type { PartnerHub, ViewTemplate } from '../../../../types/partnerAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { Pill, Segmented } from './kit'
import { TAB_KEYS, errMsg, usePT } from './hooks'

type Choice = 'inherit' | 'on' | 'off'

export function PartnerViewEditor({ view, partnerId, canEdit, onDone }: { view: PartnerHub['view']; partnerId: string; canEdit: boolean; onDone: () => void }) {
  const { t } = usePT()
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function save(body: Parameters<typeof setPartnerView>[1]) {
    setBusy(true)
    try {
      await setPartnerView(partnerId, body)
      toast.success(t('common.saved'))
      onDone()
    } catch (e) {
      toast.error(t('common.failed'), errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  const hasOwn = TAB_KEYS.some((k) => view.own[k] !== undefined && view.own[k] !== null)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-primary-text">{t('partner.template')}</span>
        <Segmented<ViewTemplate>
          value={view.template}
          disabled={!canEdit || busy}
          onChange={(v) => void save({ view: v })}
          label={t('partner.template')}
          options={[
            { value: 'full', label: t('view.templates.full') },
            { value: 'sales', label: t('view.templates.sales') },
          ]}
        />
        <p className="text-xs text-primary-text/70">{t('view.templateHelp.' + view.template)}</p>
      </div>
      <ul className="flex flex-col divide-y divide-primary-text/10 rounded-2xl border border-primary-text/10">
        {TAB_KEYS.map((k) => {
          const own = view.own[k]
          const choice: Choice = own === true ? 'on' : own === false ? 'off' : 'inherit'
          const eff = view.tabs[k]
          return (
            <li key={k} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span className="flex flex-col">
                <span className="text-sm font-semibold text-primary-text">{t(`tabs.${k}`)}</span>
                <span className="text-xs text-primary-text/70">{t('partner.nowSees')}: {eff ? t('common.yes') : t('common.no')}</span>
              </span>
              <span className="flex items-center gap-2">
                {!eff && <Pill>{t('partner.hidden')}</Pill>}
                <Segmented<Choice>
                  value={choice}
                  disabled={!canEdit || busy}
                  label={t(`tabs.${k}`)}
                  onChange={(c) => void save({ tabs: { [k]: c === 'inherit' ? null : c === 'on' } })}
                  options={[
                    { value: 'inherit', label: t('partner.byTemplate') },
                    { value: 'on', label: t('partner.show') },
                    { value: 'off', label: t('partner.hide') },
                  ]}
                />
              </span>
            </li>
          )
        })}
      </ul>
      <p className="text-xs leading-5 text-primary-text/70">{t('view.always')} {t('view.closedWins')}</p>
      {canEdit && hasOwn && (
        <AdminButton variant="secondary" size="sm" className={cn('self-start')} disabled={busy} onClick={() => void save({ resetTabs: true })}>
          <RotateCcw size={14} aria-hidden />
          {t('partner.resetTabs')}
        </AdminButton>
      )}
    </div>
  )
}
