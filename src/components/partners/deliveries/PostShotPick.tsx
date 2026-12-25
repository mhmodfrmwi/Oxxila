// «سكرين البوست»: what a good one looks like, and the partner's own picture in its place once chosen.
import { AtSign, Check, Heart, Image as ImageIcon, MessageCircle, Send } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { isImageFile } from './helpers'
import { FilePick } from './parts'

function Sample({ image }: { image?: string | null }) {
  const { t } = useTranslation('hub')
  return (
    <span className="flex size-full flex-col bg-[var(--pp-card)] text-[11px]" aria-hidden>
      <span className="flex items-center gap-1.5 px-2.5 py-2"><span className="size-6 flex-none rounded-full bg-[var(--pp-soft)]" /><b className="truncate font-semibold">{t('deliv.shot.account')}</b></span>
      <span className="grid min-h-0 flex-1 place-items-center overflow-hidden bg-[var(--pp-tint)] text-[var(--pp-link)]">
        {image ? <img src={image} alt="" className="size-full object-cover" /> : <ImageIcon size={30} strokeWidth={1.5} />}
      </span>
      <span className="flex gap-2.5 px-2.5 pt-2"><Heart size={15} /><MessageCircle size={15} /><Send size={15} /></span>
      <span className="flex flex-col gap-0.5 px-2.5 pt-1 pb-2.5 leading-4"><span className="truncate">{t('deliv.shot.caption')}</span><bdi dir="ltr" className="inline-flex items-center gap-0.5 self-start font-semibold text-[var(--pp-link)]"><AtSign size={11} />oxxila.pharma</bdi></span>
    </span>
  )
}

export function PostShotPick({ file, onPick, error, image }: { file: File | null; onPick: (file: File | null) => void; error?: string; image?: string | null }) {
  const { t } = useTranslation('hub')
  const mine = useMemo(() => (file && isImageFile(file) ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => {
    if (mine) URL.revokeObjectURL(mine)
  }, [mine])
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <figure className="mx-auto flex w-[168px] flex-none flex-col gap-1.5 sm:mx-0">
        <span className="block h-[264px] overflow-hidden rounded-[var(--pp-r3,20px)] border border-[var(--pp-line)] bg-[var(--pp-tint)]">
          {mine ? <img src={mine} alt="" className="size-full object-contain" /> : <Sample image={image} />}
        </span>
        <figcaption className="pp-m pp-s text-center">{t(mine ? 'deliv.shot.yours' : 'deliv.shot.sample')}</figcaption>
      </figure>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <FilePick label={t('deliv.add.postShot')} hint={t('deliv.add.postShotHint')} kind="screenshot" accept="image/*" file={file} onPick={onPick} error={error} sharp />
        <ul className="flex flex-col gap-1.5 text-[13.5px]">
          {(['whole', 'clean', 'original'] as const).map((k) => <li key={k} className="flex items-start gap-2"><Check size={15} strokeWidth={2.4} aria-hidden className="pp-okc mt-1 flex-none" /><span>{t(`deliv.shot.${k}`)}</span></li>)}
        </ul>
      </div>
    </div>
  )
}
