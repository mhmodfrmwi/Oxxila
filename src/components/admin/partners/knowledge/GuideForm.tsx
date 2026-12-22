// Writing one product's guide: every part a partner reads on the product page, in the same order.
import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { saveGuide } from '../../../../api/partnerKnowledgeAdmin'
import { ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH } from '../../../../config/routes'
import { cn } from '../../../../lib/cn'
import { GUIDE_LISTS, type GuideIngredient, type GuideList, type GuidePayload, type ManagedProduct } from '../../../../types/partnerKnowledge'
import { AdminButton } from '../../ui/AdminButton'
import { adminInputClass } from '../../ui/adminInputStyles'
import { usePT } from '../hub/hooks'
import { SectionCard } from '../hub/kit'
import { useDo } from '../work/helpers'
import { SaveBar } from '../work/SaveBar'
import { splitWords } from './helpers'
import { EditDelete, KeywordsField, MoveButtons, PairField, VisibilityChoice } from './parts'

/** A row in the form; `key` only keeps its boxes in place while rows move. */
type Row<T> = T & { key: number }
type Line = Row<{ ar: string; en: string }>
type Ingredient = Row<GuideIngredient>
type Texts = Pick<GuidePayload, 'nameAr' | 'nameEn' | 'taglineAr' | 'taglineEn' | 'summaryAr' | 'summaryEn' | 'routineAr' | 'routineEn' | 'visibility'>
type Form = Texts & { lists: Record<GuideList, Line[]>; ingredients: Ingredient[]; keywords: string }

let nextKey = 0
const keyed = <T extends object>(row: T): Row<T> => ({ ...row, key: nextKey++ })

function formOf({ guide: g, product }: ManagedProduct): Form {
  const lists = Object.fromEntries(GUIDE_LISTS.map((k) => [k, (g?.[k] ?? []).map(({ ar, en }) => keyed({ ar, en }))])) as Form['lists']
  return {
    nameAr: g?.nameAr ?? '', nameEn: g?.nameEn ?? (g ? '' : product.nameEn.replace(/^oxxila\s+/i, '').slice(0, 80)), taglineAr: g?.taglineAr ?? '', taglineEn: g?.taglineEn ?? '',
    summaryAr: g?.summaryAr ?? '', summaryEn: g?.summaryEn ?? '', routineAr: g?.routineAr ?? '', routineEn: g?.routineEn ?? '',
    visibility: g?.visibility ?? 'partners', keywords: (g?.keywords ?? []).join('، '), lists,
    ingredients: (g?.ingredients ?? []).map(({ nameAr, nameEn, textAr, textEn }) => keyed({ nameAr, nameEn, textAr, textEn })),
  }
}

/** What is saved: empty rows are dropped. */
function payloadOf({ lists, ingredients, keywords, ...texts }: Form): GuidePayload {
  const clean = Object.fromEntries(GUIDE_LISTS.map((k) => [k, lists[k].map(({ ar, en }) => ({ ar: ar.trim(), en: en.trim() })).filter((l) => l.ar || l.en)])) as Record<GuideList, { ar: string; en: string }[]>
  return {
    ...texts, ...clean, keywords: splitWords(keywords),
    ingredients: ingredients.map(({ nameAr, nameEn, textAr, textEn }) => ({ nameAr: nameAr.trim(), nameEn: nameEn.trim(), textAr: textAr.trim(), textEn: textEn.trim() })).filter((i) => i.nameAr || i.nameEn),
  }
}

const moved = <T,>(rows: T[], i: number, step: 1 | -1) => {
  const next = [...rows]
  ;[next[i], next[i + step]] = [next[i + step], next[i]]
  return next
}

function LineList({ name, rows, max, onChange }: { name: GuideList; rows: Line[]; max: number; onChange: (rows: Line[]) => void }) {
  const { t } = usePT()
  const wrap = useRef<HTMLDivElement>(null)
  const add = () => {
    onChange([...rows, keyed({ ar: '', en: '' })])
    window.requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>('li:last-child input')?.focus())
  }
  const set = (i: number, patch: Partial<Line>) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)))
  return (
    <SectionCard title={t(`kn.part.${name}`)} subtitle={t(`kn.partHelp.${name}`)}>
      <div ref={wrap} className="flex flex-col gap-3">
        {rows.length ? (
          <ol className="flex flex-col gap-3">
            {rows.map((row, i) => {
              const label = `${t(`kn.part.${name}`)} ${i + 1}`
              return (
                <li key={row.key} className="flex flex-wrap items-center gap-2 max-lg:rounded-xl max-lg:bg-primary-text/[0.03] max-lg:p-2.5 lg:flex-nowrap">
                  <span aria-hidden className="w-5 shrink-0 text-center text-sm font-semibold text-secondary-text tabular-nums">{i + 1}</span>
                  {(['ar', 'en'] as const).map((l) => (
                    <input key={l} type="text" value={row[l]} maxLength={400} dir={l === 'ar' ? 'rtl' : 'ltr'} lang={l} onChange={(e) => set(i, { [l]: e.target.value })} placeholder={t(`kn.lang.${l}`)} aria-label={`${label} · ${t(`kn.lang.${l}`)}`} className={cn(adminInputClass, 'min-w-0 max-lg:order-1 max-lg:basis-full lg:flex-1')} />
                  ))}
                  <span className="ms-auto flex">
                    <MoveButtons index={i} count={rows.length} name={label} onMove={(step) => onChange(moved(rows, i, step))} />
                    <EditDelete name={label} onDelete={() => onChange(rows.filter((_, n) => n !== i))} />
                  </span>
                </li>
              )
            })}
          </ol>
        ) : null}
        {rows.length < max ? <AdminButton size="sm" variant="secondary" className="self-start" onClick={add}><Plus size={14} aria-hidden />{t('kn.addLine')}</AdminButton> : null}
      </div>
    </SectionCard>
  )
}

function Ingredients({ rows, onChange }: { rows: Ingredient[]; onChange: (rows: Ingredient[]) => void }) {
  const { t } = usePT()
  const set = (i: number, patch: Partial<Ingredient>) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)))
  return (
    <SectionCard title={t('kn.part.ingredients')} subtitle={t('kn.partHelp.ingredients')}>
      <ol className="flex flex-col gap-3 empty:hidden">
        {rows.map((row, i) => {
          const label = `${t('kn.ingredient')} ${i + 1}`
          return (
            <li key={row.key} className="flex flex-col gap-3 rounded-xl bg-primary-text/[0.03] p-3 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-primary-text">{label}</span>
                <span className="flex">
                  <MoveButtons index={i} count={rows.length} name={label} onMove={(step) => onChange(moved(rows, i, step))} />
                  <EditDelete name={label} onDelete={() => onChange(rows.filter((_, n) => n !== i))} />
                </span>
              </div>
              <PairField label={t('kn.ingredientName')} ar={row.nameAr} en={row.nameEn} onAr={(v) => set(i, { nameAr: v })} onEn={(v) => set(i, { nameEn: v })} max={80} />
              <PairField label={t('kn.ingredientText')} ar={row.textAr} en={row.textEn} onAr={(v) => set(i, { textAr: v })} onEn={(v) => set(i, { textEn: v })} max={400} rows={2} />
            </li>
          )
        })}
      </ol>
      {rows.length < 40 ? <AdminButton size="sm" variant="secondary" className="self-start" onClick={() => onChange([...rows, keyed({ nameAr: '', nameEn: '', textAr: '', textEn: '' })])}><Plus size={14} aria-hidden />{t('kn.addIngredient')}</AdminButton> : null}
    </SectionCard>
  )
}

export function GuideForm({ row }: { row: ManagedProduct }) {
  const { t } = usePT()
  const navigate = useNavigate()
  const { busy, run } = useDo()
  const [form, setForm] = useState(() => formOf(row))
  const [start, setStart] = useState(() => JSON.stringify(payloadOf(form)))
  const [saved, setSaved] = useState(Boolean(row.guide))
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))
  const setList = (name: GuideList, rows: Line[]) => setForm((f) => ({ ...f, lists: { ...f.lists, [name]: rows } }))
  const now = payloadOf(form)
  const dirty = JSON.stringify(now) !== start
  const list = (name: GuideList) => <LineList key={name} name={name} rows={form.lists[name]} max={20} onChange={(rows) => setList(name, rows)} />

  const save = async () => {
    if (!(await run('save', () => saveGuide(row.product._id, now), t('common.saved')))) return
    setStart(JSON.stringify(now))
    if (saved) return
    setSaved(true)
    navigate(ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH)
  }

  return (
    <div className="flex flex-col gap-5">
      <SectionCard title={t('kn.guides.basics')}>
        <PairField label={t('kn.guides.shortName')} help={t('kn.guides.shortNameHelp')} ar={form.nameAr} en={form.nameEn} onAr={(v) => set({ nameAr: v })} onEn={(v) => set({ nameEn: v })} max={80} />
        <PairField label={t('kn.guides.tagline')} ar={form.taglineAr} en={form.taglineEn} onAr={(v) => set({ taglineAr: v })} onEn={(v) => set({ taglineEn: v })} max={160} />
        <PairField label={t('kn.part.summary')} ar={form.summaryAr} en={form.summaryEn} onAr={(v) => set({ summaryAr: v })} onEn={(v) => set({ summaryEn: v })} max={1500} rows={4} />
        <VisibilityChoice value={form.visibility} onChange={(v) => set({ visibility: v })} />
      </SectionCard>
      {list('forWho')}
      {list('notFor')}
      {list('steps')}
      <SectionCard title={t('kn.guides.routine')} subtitle={t('kn.guides.routineHelp')}>
        <PairField label={t('kn.guides.routine')} ar={form.routineAr} en={form.routineEn} onAr={(v) => set({ routineAr: v })} onEn={(v) => set({ routineEn: v })} max={400} rows={2} />
      </SectionCard>
      {list('cautions')}
      {list('say')}
      {list('dontSay')}
      <Ingredients rows={form.ingredients} onChange={(ingredients) => set({ ingredients })} />
      <SectionCard title={t('kn.guides.searchTitle')}><KeywordsField value={form.keywords} onChange={(v) => set({ keywords: v })} /></SectionCard>
      <SaveBar dirty={dirty} saved={saved} problem={false} onProblem={() => undefined} backTo={ADMIN_PARTNER_KNOWLEDGE_GUIDES_PATH}>
        <AdminButton loading={busy !== null} disabled={!dirty} onClick={() => void save()}>{t('common.save')}</AdminButton>
      </SaveBar>
    </div>
  )
}
