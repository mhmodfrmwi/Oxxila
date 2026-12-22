// Uploading pictures, and editing one picture's name, product and visibility.
import { ImagePlus, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { updateMedia, uploadMedia, type PictureUpload } from '../../../../api/partnerKnowledgeAdmin'
import { cn } from '../../../../lib/cn'
import type { KnowledgeVisibility, ManagedMedia } from '../../../../types/partnerKnowledge'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { Dialog } from '../../ui/Dialog'
import { usePT } from '../hub/hooks'
import { useDo } from '../work/helpers'
import { splitWords } from './helpers'
import { KeywordsField, LeaveDialog, PairField, ProductSelect, VisibilityChoice } from './parts'

const MAX_FILES = 10
const MAX_BYTES = 10 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
/** Narrower than this looks soft on a full screen story. */
const SHARP_FROM = 1080

type Picked = PictureUpload['files'][number] & { url: string }

const readSize = (url: string) =>
  new Promise<{ width: number; height: number } | null>((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => resolve(null)
    img.src = url
  })

export function UploadDialog({ product: first, names, onClose, onDone }: { product: string | null; names: Map<string, string>; onClose: () => void; onDone: () => void }) {
  const { t } = usePT()
  const { busy, run } = useDo()
  const [files, setFiles] = useState<Picked[]>([])
  const [problems, setProblems] = useState<string[]>([])
  const [product, setProduct] = useState(first)
  const [titleAr, setTitleAr] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [visibility, setVisibility] = useState<KnowledgeVisibility>('partners')
  const [checked, setChecked] = useState(false)
  const [over, setOver] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  // The previews live in memory until the dialog closes.
  const urls = useRef<string[]>([])
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const add = async (list: File[]) => {
    const bad: string[] = []
    const good: Picked[] = []
    for (const file of list) {
      if (!TYPES.includes(file.type)) { bad.push(t('kn.media.badType', { name: file.name })); continue }
      if (file.size > MAX_BYTES) { bad.push(t('kn.media.tooBig', { name: file.name })); continue }
      const url = URL.createObjectURL(file)
      urls.current.push(url)
      const size = await readSize(url)
      if (size) good.push({ file, url, ...size })
      else bad.push(t('kn.media.badType', { name: file.name }))
    }
    const same = (a: File, b: File) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
    const fresh = good.filter((g) => !files.some((f) => same(f.file, g.file)))
    if (files.length + fresh.length > MAX_FILES) bad.push(t('kn.media.tooMany', { count: MAX_FILES }))
    setProblems(bad)
    setFiles((now) => [...now, ...fresh].slice(0, MAX_FILES))
  }
  const drop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    void add([...e.dataTransfer.files])
  }
  const close = () => {
    if (busy || leaving) return
    if (files.length) setLeaving(true)
    else onClose()
  }
  const save = async () => {
    setChecked(true)
    if (!files.length || titleAr.trim().length < 2) return
    if (await run('upload', () => uploadMedia({ files, product, titleAr: titleAr.trim(), titleEn: titleEn.trim(), visibility }), t('kn.media.uploaded', { count: files.length }))) onDone()
  }
  const soft = files.some((f) => Math.min(f.width, f.height) < SHARP_FROM)

  return (
    <>
      <Dialog
        open
        size="lg"
        title={t('kn.media.uploadTitle')}
        onClose={close}
        footer={
          <>
            <AdminButton variant="secondary" onClick={close}>{t('common.cancel')}</AdminButton>
            <AdminButton loading={busy !== null} onClick={() => void save()}>{files.length ? t('kn.media.uploadCount', { count: files.length }) : t('kn.media.uploadYes')}</AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setOver(true) }}
              onDragLeave={() => setOver(false)}
              onDrop={drop}
              className={cn('flex w-full flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors', over ? 'border-accent bg-accent/10' : 'border-primary-text/15 hover:border-accent/50 hover:bg-accent/5', focusRingClasses)}
            >
              <ImagePlus size={26} aria-hidden className="text-accent" />
              <span className="text-sm font-semibold text-primary-text">{t('kn.media.drop')}</span>
              <span className="text-xs text-secondary-text">{t('kn.media.rules', { count: MAX_FILES })}</span>
            </button>
            <input ref={input} type="file" multiple accept={TYPES.join(',')} aria-label={t('kn.media.drop')} className="sr-only" tabIndex={-1} onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = '' }} />
            {checked && !files.length ? <p role="alert" className="text-xs text-support-error">{t('kn.media.pickOne')}</p> : null}
            {problems.map((p) => <p key={p} role="alert" className="text-xs text-support-error">{p}</p>)}
            {files.length ? (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {files.map((f) => (
                  <li key={f.url} className="relative overflow-hidden rounded-xl bg-primary-text/[0.05]">
                    <img src={f.url} alt={f.file.name} className="aspect-square w-full object-cover" />
                    <span dir="ltr" className={cn('block px-1.5 py-1 text-center text-[0.6875rem] tabular-nums', Math.min(f.width, f.height) < SHARP_FROM ? 'font-semibold text-support-warning' : 'text-secondary-text')}>{f.width}×{f.height}</span>
                    <button type="button" aria-label={t('kn.media.drop1', { name: f.file.name })} onClick={() => setFiles((now) => now.filter((x) => x !== f))} className={cn('absolute end-1 top-1 flex size-7 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80', focusRingClasses)}><X size={14} aria-hidden /></button>
                  </li>
                ))}
              </ul>
            ) : null}
            {soft ? <p className="flex items-start gap-1.5 text-xs leading-5 text-support-warning"><TriangleAlert size={14} aria-hidden className="mt-0.5 shrink-0" />{t('kn.media.soft')}</p> : null}
          </div>
          <AdminField label={t('kn.product')}>{({ id }) => <ProductSelect id={id} value={product} onChange={setProduct} names={names} />}</AdminField>
          <PairField label={t('kn.media.name')} help={files.length > 1 ? t('kn.media.nameHelp') : undefined} ar={titleAr} en={titleEn} onAr={setTitleAr} onEn={setTitleEn} max={110} required error={checked && titleAr.trim().length < 2 ? t('kn.required') : null} />
          <VisibilityChoice value={visibility} onChange={setVisibility} />
        </div>
      </Dialog>
      <LeaveDialog open={leaving} onStay={() => setLeaving(false)} onLeave={onClose} />
    </>
  )
}

/** Mounted fresh for every picture (use a key). */
export function MediaDialog({ media, names, onClose, onSaved }: { media: ManagedMedia; names: Map<string, string>; onClose: () => void; onSaved: () => void }) {
  const { t } = usePT()
  const { busy, run } = useDo()
  const [start] = useState(() => ({ product: media.product, titleAr: media.titleAr, titleEn: media.titleEn, keywords: media.keywords.join('، '), visibility: media.visibility }))
  const [form, setForm] = useState(start)
  const [leaving, setLeaving] = useState(false)
  const set = (patch: Partial<typeof start>) => setForm((f) => ({ ...f, ...patch }))
  const empty = form.titleAr.trim().length < 2
  const close = () => {
    if (busy || leaving) return
    if (JSON.stringify(form) !== JSON.stringify(start)) setLeaving(true)
    else onClose()
  }
  const save = async () => {
    if (empty) return
    if (await run('save', () => updateMedia(media._id, { ...form, keywords: splitWords(form.keywords) }), t('common.saved'))) onSaved()
  }
  return (
    <>
      <Dialog
        open
        size="lg"
        title={t('kn.media.editTitle')}
        onClose={close}
        footer={
          <>
            <AdminButton variant="secondary" onClick={close}>{t('common.cancel')}</AdminButton>
            <AdminButton loading={busy !== null} disabled={empty} onClick={() => void save()}>{t('common.save')}</AdminButton>
          </>
        }
      >
        <div className="flex flex-col gap-5">
          <AdminField label={t('kn.product')}>{({ id }) => <ProductSelect id={id} value={form.product} onChange={(v) => set({ product: v })} names={names} />}</AdminField>
          <PairField label={t('kn.media.name')} ar={form.titleAr} en={form.titleEn} onAr={(v) => set({ titleAr: v })} onEn={(v) => set({ titleEn: v })} max={120} required error={empty ? t('kn.required') : null} />
          <KeywordsField value={form.keywords} onChange={(v) => set({ keywords: v })} />
          <VisibilityChoice value={form.visibility} onChange={(v) => set({ visibility: v })} />
        </div>
      </Dialog>
      <LeaveDialog open={leaving} onStay={() => setLeaving(false)} onLeave={onClose} />
    </>
  )
}
