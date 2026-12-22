// Adding or editing one question or one ready text.
import { Tag } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { createEntry, updateEntry } from '../../../../api/partnerKnowledgeAdmin'
import { HOW_TOPICS, KNOWLEDGE_SECTIONS, TEMPLATE_FORMATS, type EntryPayload, type HowTopic, type KnowledgeSection, type ManagedEntry, type TemplateFormat } from '../../../../types/partnerKnowledge'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { AdminSwitch } from '../../ui/AdminSwitch'
import { Drawer } from '../../ui/Drawer'
import { Select } from '../../ui/Select'
import { usePT } from '../hub/hooks'
import { useDo } from '../work/helpers'
import { splitWords } from './helpers'
import { KeywordsField, LeaveDialog, PairField, ProductSelect, VisibilityChoice } from './parts'

type Form = Omit<EntryPayload, 'keywords'> & { keywords: string }

const CODE = '{الكود}'
const blank = (kind: EntryPayload['kind'], product: string | null): Form => ({
  kind, section: kind === 'faq' ? 'products' : null, format: kind === 'template' ? 'post' : null, product, topic: null,
  titleAr: '', titleEn: '', bodyAr: '', bodyEn: '', keywords: '', featured: false, visibility: 'partners',
})
const formOf = (e: ManagedEntry): Form => ({
  kind: e.kind, section: e.section, topic: e.topic ?? null, format: e.format, product: e.product, titleAr: e.titleAr, titleEn: e.titleEn, bodyAr: e.bodyAr, bodyEn: e.bodyEn,
  keywords: e.keywords.join('، '), featured: e.featured, visibility: e.visibility,
})

/** Mounted fresh for every entry (use a key), so it always starts from that entry. */
export function EntryDrawer({ kind, entry, product, names, onClose, onSaved }: {
  kind: EntryPayload['kind']
  entry: ManagedEntry | null
  /** The product the list is filtered on: a new entry starts with it. */
  product: string | null
  names: Map<string, string>
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = usePT()
  const { t: tHub } = useTranslation('hub')
  const { busy, run } = useDo()
  const [start] = useState<Form>(() => (entry ? formOf(entry) : blank(kind, product)))
  const [form, setForm] = useState(start)
  const [checked, setChecked] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const bodyRef = useRef<HTMLTextAreaElement>(null)
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))
  const dirty = JSON.stringify(form) !== JSON.stringify(start)
  const missing = (text: string) => (checked && text.trim().length < 2 ? t('kn.required') : null)

  const close = () => {
    if (busy || leaving) return
    if (dirty) setLeaving(true)
    else onClose()
  }
  const save = async () => {
    setChecked(true)
    if (form.titleAr.trim().length < 2 || form.bodyAr.trim().length < 2) return
    const { kind: _kind, ...rest } = form
    const body = { ...rest, keywords: splitWords(form.keywords) }
    if (await run('save', () => (entry ? updateEntry(entry._id, body) : createEntry({ ...body, kind: _kind })), t('common.saved'))) onSaved()
  }
  const addCode = () => {
    const box = bodyRef.current
    const at = box?.selectionStart ?? form.bodyAr.length
    set({ bodyAr: `${form.bodyAr.slice(0, at)}${CODE}${form.bodyAr.slice(box?.selectionEnd ?? at)}` })
    window.requestAnimationFrame(() => { box?.focus(); box?.setSelectionRange(at + CODE.length, at + CODE.length) })
  }

  const faq = kind === 'faq'
  return (
    <>
      <Drawer
        open
        width="xl"
        className="max-w-3xl!"
        title={t(`kn.${kind}.${entry ? 'editTitle' : 'addTitle'}`)}
        onClose={close}
        footer={
          <div className="flex justify-end gap-2">
            <AdminButton variant="secondary" onClick={close}>{t('common.cancel')}</AdminButton>
            <AdminButton loading={busy !== null} onClick={() => void save()}>{t('common.save')}</AdminButton>
          </div>
        }
      >
        <div className="flex flex-col gap-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField label={t(faq ? 'kn.section' : 'kn.format')}>
              {({ id }) => faq ? (
                <Select id={id} value={form.section ?? 'products'} onValueChange={(v) => set({ section: v as KnowledgeSection })} options={KNOWLEDGE_SECTIONS.map((v) => ({ value: v, label: tHub(`know.section.${v}`) }))} />
              ) : (
                <Select id={id} value={form.format ?? 'post'} onValueChange={(v) => set({ format: v as TemplateFormat })} options={TEMPLATE_FORMATS.map((v) => ({ value: v, label: tHub(`know.format.${v}`) }))} />
              )}
            </AdminField>
            <AdminField label={t('kn.product')}>
              {({ id }) => <ProductSelect id={id} value={form.product} onChange={(v) => set({ product: v })} names={names} />}
            </AdminField>
          </div>
          <PairField label={t(`kn.${kind}.title`)} ar={form.titleAr} en={form.titleEn} onAr={(v) => set({ titleAr: v })} onEn={(v) => set({ titleEn: v })} max={200} required error={missing(form.titleAr)} />
          <div className="flex flex-col gap-2">
            <PairField label={t(`kn.${kind}.body`)} ar={form.bodyAr} en={form.bodyEn} onAr={(v) => set({ bodyAr: v })} onEn={(v) => set({ bodyEn: v })} max={4000} rows={faq ? 6 : 11} required error={missing(form.bodyAr)} arRef={bodyRef} />
            {faq ? null : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-secondary-text">
                <AdminButton size="sm" variant="secondary" onClick={addCode}><Tag size={13} aria-hidden />{t('kn.addCode')}</AdminButton>
                {t('kn.codeHelp')}
              </div>
            )}
          </div>
          {faq ? (
            <AdminField label={t('kn.how.under')}>
              {({ id }) => <Select id={id} value={form.topic ?? 'none'} onValueChange={(v) => set({ topic: v === 'none' ? null : (v as HowTopic) })} options={[{ value: 'none', label: t('kn.how.underNone') }, ...HOW_TOPICS.map((v) => ({ value: v, label: t(`kn.how.topic.${v}`) }))]} />}
            </AdminField>
          ) : null}
          <KeywordsField value={form.keywords} onChange={(v) => set({ keywords: v })} />
          <VisibilityChoice value={form.visibility} onChange={(v) => set({ visibility: v })} />
          <AdminSwitch checked={form.featured} onChange={(v) => set({ featured: v })} label={t('kn.featured')} description={t('kn.featuredHelp')} />
        </div>
      </Drawer>
      <LeaveDialog open={leaving} onStay={() => setLeaving(false)} onLeave={onClose} />
    </>
  )
}
