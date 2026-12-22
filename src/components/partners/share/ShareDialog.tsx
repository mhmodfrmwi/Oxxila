// «شارك كودك»: one button for each place, each with a link of its own, so «جالك منين» can count it.
import '../../../styles/partners-share.css'
import { ArrowRight, Copy, Download, Ellipsis } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../context/ToastContext'
import { shareLink, type ShareSource } from '../../../lib/invite'
import type { PartnerShell } from '../../../types/partnerHub'
import { discountLabel } from '../../../utils/partnerHub'
import { PButton, PDialog, Skeleton } from '../ui'
import { SourceIcon } from './sources'

const WAYS: ShareSource[] = ['wa', 'ig', 'fb', 'tt', 'tg']

export function ShareDialog({ shell, start, onClose }: { shell: Pick<PartnerShell, 'code' | 'discount'>; start: 'ways' | 'qr'; onClose: () => void }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const [view, setView] = useState(start)
  const { code } = shell
  const text = t('share.message', { code, discount: discountLabel(t, shell.discount) })

  async function copy(value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(done)
    } catch {
      toast.error(t('share.failed'))
    }
  }
  /** Instagram and TikTok take no text from outside: the link is copied and the app opens to paste it. */
  const paste = (via: ShareSource) => via === 'ig' || via === 'tt'
  const href = (via: ShareSource) => {
    const url = encodeURIComponent(shareLink(code, via))
    switch (via) {
      case 'wa': return `https://wa.me/?text=${encodeURIComponent(`${text}\n${shareLink(code, via)}`)}`
      case 'fb': return `https://www.facebook.com/sharer/sharer.php?u=${url}`
      case 'tg': return `https://t.me/share/url?url=${url}&text=${encodeURIComponent(text)}`
      case 'ig': return 'https://www.instagram.com/'
      default: return 'https://www.tiktok.com/'
    }
  }
  const canShare = typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches

  if (view === 'qr') {
    return (
      <PDialog title={t('share.qrTitle')} lead={t('share.qrLead')} onClose={onClose}>
        <Qr code={code} />
        {start === 'ways' ? (
          <PButton kind="g" className="mt-2" onClick={() => setView('ways')}><ArrowRight size={16} aria-hidden className="ltr:-scale-x-100" />{t('share.otherWays')}</PButton>
        ) : null}
      </PDialog>
    )
  }
  return (
    <PDialog title={t('share.title')} lead={t('share.lead')} onClose={onClose}>
      <ul className="ps-ways">
        {WAYS.map((via) => (
          <li key={via}>
            <a href={href(via)} target="_blank" rel="noopener noreferrer" className="pp-plain" onClick={paste(via) ? () => void copy(`${text}\n${shareLink(code, via)}`, t('share.pasteIt', { app: t(`share.via.${via}`) })) : undefined}>
              <SourceIcon via={via} size={46} />
              <b>{t(`share.via.${via}`)}</b>
            </a>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => setView('qr')}><SourceIcon via="qr" size={46} /><b>{t('share.via.qr')}</b></button>
        </li>
      </ul>
      <p className="pp-m pp-s mt-3">{t('share.pasteNote')}</p>
      <div className="ps-link">
        <bdi dir="ltr">{shareLink(code).replace(/^https?:\/\//, '')}</bdi>
        <PButton kind="l" size="sm" icon={Copy} onClick={() => void copy(`${text}\n${shareLink(code)}`, t('share.messageCopied'))}>{t('dash.copy')}</PButton>
      </div>
      {canShare ? (
        <PButton kind="g" icon={Ellipsis} className="mt-2" onClick={() => void navigator.share({ text, url: shareLink(code) }).catch(() => {})}>{t('share.more')}</PButton>
      ) : null}
    </PDialog>
  )
}

/** The QR of the partner's link, to print or put in a story. */
function Qr({ code }: { code: string }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const [cells, setCells] = useState<boolean[][] | null>(null)
  useEffect(() => {
    let active = true
    import('uqr')
      .then(({ encode }) => active && setCells(encode(shareLink(code, 'qr'), { ecc: 'M', border: 2 }).data))
      .catch(() => active && toast.error(t('errors.network')))
    return () => {
      active = false
    }
  }, [code, t, toast])

  function save() {
    if (!cells) return
    const step = Math.floor(1080 / cells.length)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = step * cells.length
    const pen = canvas.getContext('2d')
    if (!pen) return
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.fillStyle = '#2e2170'
    cells.forEach((row, y) => row.forEach((on, x) => on && pen.fillRect(x * step, y * step, step, step)))
    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `oxxila-${code}.png`
    link.click()
  }

  if (!cells) return <Skeleton className="mx-auto aspect-square w-60" />
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="ps-qr">
        <svg viewBox={`0 0 ${cells.length} ${cells.length}`} role="img" aria-label={t('share.qrTitle')} shapeRendering="crispEdges">
          <path fill="#2e2170" d={cells.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('')} />
        </svg>
        <b dir="ltr">{code}</b>
      </div>
      <PButton icon={Download} onClick={save}>{t('share.qrSave')}</PButton>
    </div>
  )
}
