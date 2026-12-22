// Editing one «how it works» guide: the idea, its steps with their pictures, the example and the common mistakes.
import { ExternalLink, ImagePlus, Loader2, Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { saveHow, uploadHowPicture } from '../../../../api/partnerKnowledgeAdmin'
import { ADMIN_PARTNER_KNOWLEDGE_HOW_PATH, ADMIN_PARTNER_KNOWLEDGE_PATH } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import type { HowPayload, HowPicture, HowStep, ManagedHow } from '../../../../types/partnerKnowledge'
import { howPicture } from '../../../../utils/partnerKnowledge'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { adminButtonClasses } from '../../ui/adminButtonStyles'
import { usePT } from '../hub/hooks'
import { SectionCard } from '../hub/kit'
import { useDo } from '../work/helpers'
import { SaveBar } from '../work/SaveBar'
import { keyed, moved, pictureProblem, PICTURE_TYPES, readSize, splitWords, type Line, type Row } from './helpers'
import { LineList } from './LineList'
import { EditDelete, KeywordsField, MoveButtons, PairField, VisibilityChoice } from './parts'

const MAX_STEPS = 15
/** `key` belongs to the form's row; `id` is the step's own name that a «؟» points at, and is kept as it is. */
type StepRow = Row<Omit<HowStep, 'key'> & { id: string }>
type Texts = Pick<HowPayload, 'titleAr' | 'titleEn' | 'introAr' | 'introEn' | 'exampleAr' | 'exampleEn' | 'visibility'>
type Form = Texts & { steps: StepRow[]; mistakes: Line[]; keywords: string }

const formOf = (g: ManagedHow): Form => ({
  titleAr: g.titleAr, titleEn: g.titleEn, introAr: g.introAr, introEn: g.introEn, exampleAr: g.exampleAr, exampleEn: g.exampleEn, visibility: g.visibility,
  keywords: g.keywords.join('، '),
  mistakes: g.mistakes.map(({ ar, en }) => keyed({ ar, en })),
  steps: g.steps.map(({ key: id, titleAr, titleEn, textAr, textEn, imageAr, imageEn }) => keyed({ id, titleAr, titleEn, textAr, textEn, imageAr, imageEn })),
})

/** What is saved: empty rows are dropped. */
const payloadOf = ({ steps, mistakes, keywords, ...texts }: Form): HowPayload => ({
  ...texts,
  keywords: splitWords(keywords),
  mistakes: mistakes.map(({ ar, en }) => ({ ar: ar.trim(), en: en.trim() })).filter((l) => l.ar || l.en),
  steps: steps
    .map(({ id, titleAr, titleEn, textAr, textEn, imageAr, imageEn }) => ({ key: id, titleAr: titleAr.trim(), titleEn: titleEn.trim(), textAr: textAr.trim(), textEn: textEn.trim(), imageAr, imageEn }))
    .filter((s) => s.titleAr || s.titleEn || s.textAr || s.textEn || s.imageAr || s.imageEn),
})

function PictureBox({ label, value, onChange, onBusy }: { label: string; value: HowPicture | null; onChange: (v: HowPicture | null) => void; onBusy: (step: 1 | -1) => void }) {
  const { t } = usePT()
  const { busy, run } = useDo()
  const [problem, setProblem] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const pick = async (file: File | undefined) => {
    if (!file) return
    const local = URL.createObjectURL(file)
    const size = await readSize(local)
    URL.revokeObjectURL(local)
    const bad = pictureProblem(file) ?? (size ? null : 'badType')
    setProblem(bad ? t(`kn.media.${bad}`, { name: file.name }) : null)
    if (bad || !size) return
    onBusy(1)
    await run('upload', async () => {
      const { data } = await uploadHowPicture(file)
      if (data) onChange({ url: data.url, ...size })
    })
    onBusy(-1)
  }
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium text-primary-text">{t('kn.how.picture')} <span className="font-normal text-secondary-text">{label}</span></span>
      <span className="relative">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy !== null}
          aria-label={`${t(value ? 'kn.how.swap' : 'kn.how.addPicture')} · ${label}`}
          className={cn('flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-primary-text/20 bg-primary-text/[0.03] text-xs font-medium text-secondary-text transition-colors hover:border-accent hover:text-accent', focusRingClasses)}
        >
          {busy ? <Loader2 size={20} aria-label={t('kn.how.uploading')} className="animate-spin" /> : value ? <img src={howPicture(value.url)} alt="" loading="lazy" className="h-full w-full object-contain" /> : <span className="flex flex-col items-center gap-1.5"><ImagePlus size={20} aria-hidden />{t('kn.how.addPicture')}</span>}
        </button>
        {value && !busy ? (
          <button type="button" onClick={() => onChange(null)} aria-label={`${t('kn.how.removePicture')} · ${label}`} title={t('kn.how.removePicture')} className={cn('absolute end-2 top-2 flex size-8 items-center justify-center rounded-lg bg-background text-secondary-text shadow ring-1 ring-primary-text/10 hover:text-support-error', focusRingClasses)}><X size={15} aria-hidden /></button>
        ) : null}
      </span>
      {problem ? <p role="alert" className="text-xs text-support-error">{problem}</p> : null}
      <input ref={input} type="file" accept={PICTURE_TYPES.join(',')} hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
    </div>
  )
}

function Steps({ rows, onChange, onSet, onBusy }: { rows: StepRow[]; onChange: (rows: StepRow[]) => void; onSet: (key: number, patch: Partial<StepRow>) => void; onBusy: (step: 1 | -1) => void }) {
  const { t } = usePT()
  return (
    <SectionCard title={t('kn.how.steps')} subtitle={t('kn.how.stepsHelp')}>
      <ol className="flex flex-col gap-3 empty:hidden">
        {rows.map((row, i) => {
          const label = `${t('kn.how.step')} ${i + 1}`
          return (
            <li key={row.key} className="flex flex-col gap-3 rounded-xl bg-primary-text/[0.03] p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-primary-text">{label}</span>
                <span className="flex">
                  <MoveButtons index={i} count={rows.length} name={label} onMove={(step) => onChange(moved(rows, i, step))} />
                  <EditDelete name={label} onDelete={() => onChange(rows.filter((r) => r !== row))} />
                </span>
              </div>
              <PairField label={t('kn.how.stepTitle')} ar={row.titleAr} en={row.titleEn} onAr={(v) => onSet(row.key, { titleAr: v })} onEn={(v) => onSet(row.key, { titleEn: v })} max={120} />
              <PairField label={t('kn.how.stepText')} ar={row.textAr} en={row.textEn} onAr={(v) => onSet(row.key, { textAr: v })} onEn={(v) => onSet(row.key, { textEn: v })} max={700} rows={3} />
              <div className="grid grid-cols-2 gap-3">
                <PictureBox label={t('kn.lang.ar')} value={row.imageAr} onChange={(v) => onSet(row.key, { imageAr: v })} onBusy={onBusy} />
                <PictureBox label={t('kn.lang.en')} value={row.imageEn} onChange={(v) => onSet(row.key, { imageEn: v })} onBusy={onBusy} />
              </div>
            </li>
          )
        })}
      </ol>
      {rows.length < MAX_STEPS ? <AdminButton size="sm" variant="secondary" className="self-start" onClick={() => onChange([...rows, keyed({ id: '', titleAr: '', titleEn: '', textAr: '', textEn: '', imageAr: null, imageEn: null })])}><Plus size={14} aria-hidden />{t('kn.how.addStep')}</AdminButton> : null}
    </SectionCard>
  )
}

export function HowForm({ guide }: { guide: ManagedHow }) {
  const { t } = usePT()
  const { busy, run } = useDo()
  const [form, setForm] = useState(() => formOf(guide))
  const [start, setStart] = useState(() => JSON.stringify(payloadOf(form)))
  const [checked, setChecked] = useState(false)
  // Pictures still on their way up: saving waits for them.
  const [uploading, setUploading] = useState(0)
  const top = useRef<HTMLDivElement>(null)
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))
  const setStep = (key: number, patch: Partial<StepRow>) => setForm((f) => ({ ...f, steps: f.steps.map((s) => (s.key === key ? { ...s, ...patch } : s)) }))
  const now = payloadOf(form)
  const dirty = JSON.stringify(now) !== start
  const noTitle = form.titleAr.trim().length < 2
  const showProblem = () => top.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })

  const save = async () => {
    setChecked(true)
    if (noTitle) return showProblem()
    if (await run('save', () => saveHow(guide._id, now), t('common.saved'))) setStart(JSON.stringify(now))
  }

  return (
    <div className="flex flex-col gap-5">
      <div ref={top}>
        <SectionCard
          title={t('kn.guides.basics')}
          subtitle={t('kn.how.numbers')}
          actions={form.visibility === 'hidden' ? undefined : <Link to={`${ADMIN_PARTNER_KNOWLEDGE_PATH}/how/${guide.topic}`} className={adminButtonClasses({ size: 'sm', variant: 'secondary' })}><ExternalLink size={13} aria-hidden />{t('kn.guides.see')}</Link>}
        >
          <PairField label={t('kn.how.name')} ar={form.titleAr} en={form.titleEn} onAr={(v) => set({ titleAr: v })} onEn={(v) => set({ titleEn: v })} max={120} required error={checked && noTitle ? t('kn.required') : null} />
          <PairField label={t('kn.how.intro')} ar={form.introAr} en={form.introEn} onAr={(v) => set({ introAr: v })} onEn={(v) => set({ introEn: v })} max={600} rows={3} />
          <VisibilityChoice value={form.visibility} onChange={(v) => set({ visibility: v })} />
        </SectionCard>
      </div>
      <Steps rows={form.steps} onChange={(steps) => set({ steps })} onSet={setStep} onBusy={(n) => setUploading((x) => x + n)} />
      <SectionCard title={t('kn.how.example')} subtitle={t('kn.how.exampleHelp')}>
        <PairField label={t('kn.how.example')} ar={form.exampleAr} en={form.exampleEn} onAr={(v) => set({ exampleAr: v })} onEn={(v) => set({ exampleEn: v })} max={900} rows={4} />
      </SectionCard>
      <LineList title={t('kn.how.mistakes')} help={t('kn.partHelp.forWho')} rows={form.mistakes} max={12} onChange={(mistakes) => set({ mistakes })} />
      <SectionCard title={t('kn.guides.searchTitle')}><KeywordsField value={form.keywords} onChange={(v) => set({ keywords: v })} /></SectionCard>
      <SaveBar dirty={dirty || uploading > 0} saved problem={checked && noTitle} onProblem={showProblem} backTo={ADMIN_PARTNER_KNOWLEDGE_HOW_PATH}>
        <AdminButton loading={busy !== null} disabled={!dirty || uploading > 0} onClick={() => void save()}>{t('common.save')}</AdminButton>
      </SaveBar>
    </div>
  )
}
