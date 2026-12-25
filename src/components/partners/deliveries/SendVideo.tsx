// Sending the original video: a button that opens a dialog, and the note shown when the team asked for it.
import { Film } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../context/ToastContext'
import { isStopped, isVideoFile, VIDEO_ACCEPT } from '../../../lib/mediaUploads'
import { sendVideo } from '../../../lib/sendVideo'
import type { MyContent } from '../../../types/partnerDeliveries'
import { Banner, Meter, PButton, PDialog } from '../ui'
import { deliveryError } from './helpers'

const MAX_MB = 1024

export function SendVideoButton({ content, onDone, kind = 'l' }: { content: MyContent; onDone: () => void; kind?: 'l' | 'p' }) {
  const { t } = useTranslation('hub')
  const [open, setOpen] = useState(false)
  return (
    <>
      <PButton kind={kind} size="sm" icon={Film} onClick={() => setOpen(true)}>{t(content.file.owed ? 'deliv.video.finish' : 'deliv.video.cta')}</PButton>
      {open ? <SendVideoDialog content={content} onClose={() => setOpen(false)} onDone={() => { setOpen(false); onDone() }} /> : null}
    </>
  )
}

/** The team asked for the original of this one, or its upload stopped half way. */
export function AskedVideo({ content, onDone }: { content: MyContent; onDone: () => void }) {
  const { t } = useTranslation('hub')
  return (
    <Banner tone="wa" icon={Film} title={t(content.file.owed ? 'deliv.video.owedTitle' : 'deliv.video.askedTitle')} actions={<SendVideoButton kind="p" content={content} onDone={onDone} />}>
      {t(content.file.owed ? 'deliv.video.owedText' : 'deliv.video.askedText')}{content.url ? <> <a href={content.url} target="_blank" rel="noopener noreferrer" className="pp-uline">{t('deliv.video.which')}</a></> : null}
    </Banner>
  )
}

function SendVideoDialog({ content, onClose, onDone }: { content: MyContent; onClose: () => void; onDone: () => void }) {
  const { t } = useTranslation('hub')
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const stop = useRef<AbortController | null>(null)
  const [sending, setSending] = useState<{ percent: number; waiting: boolean } | null>(null)
  const [problem, setProblem] = useState('')
  useEffect(() => () => stop.current?.abort(), [])

  async function send(file: File | undefined) {
    if (!file) return
    if (!isVideoFile(file)) return setProblem(t('deliv.video.notVideo'))
    if (file.size > MAX_MB * 1024 * 1024) return setProblem(t('deliv.video.tooBig'))
    const control = new AbortController()
    stop.current = control
    setProblem('')
    setSending({ percent: 0, waiting: false })
    try {
      await sendVideo(content._id, file, (percent, waiting) => setSending({ percent, waiting }), control.signal)
      toast.success(t('deliv.video.done'))
      onDone()
    } catch (error) {
      if (isStopped(error)) return
      setProblem(deliveryError(t, error))
      setSending(null)
    }
  }

  return (
    <PDialog
      title={t('deliv.video.title')}
      lead={t('deliv.video.lead')}
      onClose={onClose}
      footer={sending ? <PButton kind="l" onClick={onClose}>{t('deliv.video.stop')}</PButton> : <><PButton onClick={() => input.current?.click()}>{t('deliv.video.pick')}</PButton><PButton kind="l" onClick={onClose}>{t('deliv.cancel')}</PButton></>}
    >
      <input ref={input} type="file" accept={VIDEO_ACCEPT} aria-label={t('deliv.video.pick')} className="sr-only" onChange={(e) => { void send(e.target.files?.[0]); e.target.value = '' }} />
      {sending ? (
        <div className="flex flex-col gap-1.5" aria-live="polite">
          <Meter percent={sending.percent} label={t('deliv.uploading')} />
          <span className="pp-m pp-s">{sending.waiting ? t('deliv.video.waiting') : t('deliv.uploadingPct', { percent: sending.percent })}</span>
          <span className="pp-m pp-s">{t('deliv.video.stay')}</span>
        </div>
      ) : (
        <p className="pp-m">{t('deliv.video.limits')}</p>
      )}
      {problem ? <p role="alert" className="pp-alert mt-3">{problem}</p> : null}
    </PDialog>
  )
}
