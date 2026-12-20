// PR stock dialogs: move units in or out, and send a gift to a partner.
import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { allocateStock, createGift } from '../../../../api/partnerWork.admin'
import { useToast } from '../../../../context/ToastContext'
import type { ProductRef } from '../../../../types/partnerWorkAdmin'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField, AdminNumberInput } from '../../ui/AdminField'
import { Dialog } from '../../ui/Dialog'
import { adminInputClass } from '../../ui/adminInputStyles'
import { Segmented } from '../hub/kit'
import { textArea, useWork, type PickedPartner } from './helpers'
import { PartnerPicker, ProductPicker } from './pickers'

/** Move units from the store into PR stock (+) or back (−). */
export function AllocateDialog({ open, product, onClose, onDone }: { open: boolean; product: ProductRef | null; onClose: () => void; onDone: () => void }) {
  const { t, pick, err } = useWork()
  const toast = useToast()
  const [picked, setPicked] = useState<ProductRef | null>(null)
  const [dir, setDir] = useState<'in' | 'out'>('in')
  const [qty, setQty] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)

  useEffect(() => {
    if (!open) return
    setPicked(product)
    setDir('in')
    setQty('')
    setNote('')
    setTried(false)
  }, [open, product])

  const n = Number(qty)
  const bad = !picked || !Number.isInteger(n) || n < 1
  async function save() {
    setTried(true)
    if (bad || !picked) return
    setBusy(true)
    try {
      await allocateStock({ product: picked._id, qty: dir === 'in' ? n : -n, ...(note.trim() ? { note: note.trim() } : {}) })
      toast.success(t('work.allocate.done'))
      onDone()
      onClose()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      title={t('work.allocate.title')}
      description={t('work.allocate.help')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton loading={busy} onClick={() => void save()}>{t('work.allocate.save')}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <AdminField label={t('work.allocate.product')} error={tried && !picked ? t('work.allocate.errProduct') : undefined}>
          {() =>
            picked ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-text/10 px-3 py-2 text-sm">
                <span className="font-medium text-primary-text">{pick(picked.nameAr, picked.nameEn)}</span>
                <span className="text-xs text-primary-text/55">
                  {picked.stock !== undefined && `${t('work.allocate.store', { n: picked.stock })} · `}
                  {t('work.product.prLeft', { n: picked.prLeft ?? 0 })}
                </span>
                {!product && <button type="button" className="text-xs text-accent hover:underline" onClick={() => setPicked(null)}>{t('work.allocate.change')}</button>}
              </div>
            ) : (
              <ProductPicker onPick={setPicked} />
            )
          }
        </AdminField>
        <Segmented<'in' | 'out'>
          value={dir}
          onChange={setDir}
          label={t('work.allocate.direction')}
          options={[{ value: 'in', label: t('work.allocate.in') }, { value: 'out', label: t('work.allocate.out') }]}
        />
        <p className="text-xs text-primary-text/55">{t(dir === 'in' ? 'work.allocate.inHelp' : 'work.allocate.outHelp')}</p>
        <AdminField label={t('work.allocate.qty')} error={tried && bad && picked ? t('work.allocate.errQty') : undefined}>
          {({ id }) => <AdminNumberInput id={id} min={1} value={qty} suffix={t('work.batchForm.unit')} onValueChange={setQty} />}
        </AdminField>
        <AdminField label={t('work.allocate.note')}>
          {({ id }) => <input id={id} className={adminInputClass} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />}
        </AdminField>
      </div>
    </Dialog>
  )
}

/** One-off gift: partner, products, quantity and a personal message. */
export function GiftDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const { t, pick, err } = useWork()
  const toast = useToast()
  const [partner, setPartner] = useState<PickedPartner[]>([])
  const [items, setItems] = useState<{ product: ProductRef; qty: string }[]>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)

  useEffect(() => {
    if (!open) return
    setPartner([])
    setItems([])
    setMessage('')
    setTried(false)
  }, [open])

  const errors = {
    partner: partner.length === 0 ? t('work.gift.errPartner') : undefined,
    items: items.length === 0 || items.some((i) => !(Number(i.qty) >= 1)) ? t('work.gift.errItems') : undefined,
  }
  async function send() {
    setTried(true)
    if (errors.partner || errors.items) return
    setBusy(true)
    try {
      await createGift({ partner: partner[0]._id, items: items.map((i) => ({ product: i.product._id, qty: Number(i.qty) })), message: message.trim() })
      toast.success(t('work.gift.done'))
      onDone()
      onClose()
    } catch (e) {
      toast.error(t('common.failed'), err(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={t('work.gift.title')}
      description={t('work.gift.help')}
      footer={
        <>
          <AdminButton variant="secondary" onClick={onClose}>{t('common.cancel')}</AdminButton>
          <AdminButton loading={busy} onClick={() => void send()}>{t('work.gift.send')}</AdminButton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <AdminField label={t('work.gift.partner')} error={tried ? errors.partner : undefined}>
          {() => <PartnerPicker single value={partner} onChange={setPartner} />}
        </AdminField>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-primary-text">{t('work.gift.products')}</span>
          {items.map((i, k) => (
            <div key={i.product._id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm text-primary-text">
                {pick(i.product.nameAr, i.product.nameEn)}
                <span className="ms-2 text-xs text-primary-text/50">{t('work.product.prLeft', { n: i.product.prLeft ?? 0 })}</span>
              </span>
              <div className="w-32">
                <AdminNumberInput aria-label={t('work.gift.qty')} min={1} value={i.qty} onValueChange={(v) => setItems(items.map((x, j) => (j === k ? { ...x, qty: v } : x)))} />
              </div>
              <AdminButton variant="ghost" size="sm" aria-label={t('common.remove')} onClick={() => setItems(items.filter((_, j) => j !== k))}>
                <Trash2 size={15} aria-hidden />
              </AdminButton>
            </div>
          ))}
          <ProductPicker exclude={items.map((i) => i.product._id)} onPick={(p) => setItems([...items, { product: p, qty: '1' }])} />
          {tried && errors.items && <p className="text-xs text-support-error" role="alert">{errors.items}</p>}
        </div>
        <AdminField label={t('work.gift.message')} help={t('work.gift.messageHelp')}>
          {({ id }) => <textarea id={id} className={textArea} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />}
        </AdminField>
      </div>
    </Dialog>
  )
}
