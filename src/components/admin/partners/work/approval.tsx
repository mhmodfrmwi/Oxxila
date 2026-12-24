// What campaigns and challenges share: the budget dialog, and sending one back with what to change.
import { useState } from 'react'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../../ui/AdminField'
import { Dialog } from '../../ui/Dialog'
import { parseBudget, textArea, useWork } from './helpers'

export type BudgetKey = 'cash' | 'units' | 'points'
export interface BudgetField {
  key: BudgetKey
  value: number | null
  /** What it is now promising or using, in words. */
  help?: string
}

/** Mount it when it opens, so it starts from the saved numbers. */
export function BudgetDialog({ name, fields, busy, onClose, onSave }: { name: string; fields: BudgetField[]; busy: boolean; onClose: () => void; onSave: (values: Partial<Record<BudgetKey, number | null>>) => void }) {
  const { t } = useWork()
  const [text, setText] = useState<Partial<Record<BudgetKey, string>>>(() => Object.fromEntries(fields.map((f) => [f.key, f.value === null ? '' : String(f.value)])))
  const bad = fields.filter((f) => parseBudget(text[f.key] ?? '') === undefined)
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={t('work.budget.title', { name })}
      description={t('work.budget.help')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton loading={busy} disabled={bad.length > 0} onClick={() => onSave(Object.fromEntries(fields.map((f) => [f.key, parseBudget(text[f.key] ?? '') ?? null])))}>{t('common.save')}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {fields.map((f) => (
          <AdminField key={f.key} label={t(`work.budget.${f.key}`)} help={f.help} error={bad.includes(f) ? t('work.budget.bad') : undefined}>
            {({ id }) => <AdminNumberInput id={id} min={0} placeholder={t('work.budget.none')} value={text[f.key] ?? ''} suffix={t(`work.budget.unit_${f.key}`)} onValueChange={(v) => setText((x) => ({ ...x, [f.key]: v }))} />}
          </AdminField>
        ))}
      </div>
    </Dialog>
  )
}

export function ReturnDialog({ name, busy, onClose, onSend }: { name: string; busy: boolean; onClose: () => void; onSend: (note: string) => void }) {
  const { t } = useWork()
  const [note, setNote] = useState('')
  return (
    <Dialog
      open
      onClose={onClose}
      size="sm"
      title={t('work.approval.returnTitle', { name })}
      description={t('work.approval.returnHelp')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton loading={busy} onClick={() => onSend(note.trim())}>{t('work.approval.return')}</AdminButton>
        </>
      }
    >
      <AdminField label={t('work.approval.note')}>
        {({ id }) => <textarea id={id} className={textArea} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />}
      </AdminField>
    </Dialog>
  )
}
