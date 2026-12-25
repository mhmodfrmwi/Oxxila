// Make or change a saved group: its name, its rules, and who is in it right now.
import { CalendarDays, Clapperboard, TrendingUp, UserPlus, UserRound, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { previewGroup, saveGroup } from '../../../../api/partnerAutomation'
import { cn } from '../../../../lib/cn'
import type { Tier } from '../../../../types/partnerAdmin'
import type { GroupMember, GroupRules, PartnerGroup } from '../../../../types/partnerAutomation'
import { focusRingClasses } from '../../../ui/interactionStyles'
import { AdminButton } from '../../ui/AdminButton'
import { AdminField } from '../../ui/AdminField'
import { adminInputClass } from '../../ui/adminInputStyles'
import { AdminSwitch } from '../../ui/AdminSwitch'
import { Drawer } from '../../ui/Drawer'
import { useAct, useCT } from '../content/helpers'
import { tierLabel } from '../hub/hooks'
import { AvatarStack } from '../messages/MessageParts'
import type { PickedPartner } from '../work/helpers'
import { PartnerPicker } from '../work/pickers'
import { groupLook, STARTS, type Start } from './look'
import { hasRule, NO_RULES } from './rules'

type Form = Omit<GroupRules, 'days' | 'joinedDays' | 'salesMin' | 'salesMax'> & Record<'days' | 'joinedDays' | 'salesMin' | 'salesMax', string>

const text = (n: number | null) => (n === null ? '' : String(n))
const formOf = (r: GroupRules): Form => ({ ...r, days: String(r.days), joinedDays: text(r.joinedDays), salesMin: text(r.salesMin), salesMax: text(r.salesMax) })
const number = (v: string) => (v.trim() === '' ? null : Number(v))
const badDays = (v: string) => !(Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 365)
const badAmount = (v: string) => v !== '' && !(Number(v) >= 0)

const SmallNumber = (props: InputHTMLAttributes<HTMLInputElement>) => (
  <span className="w-24 shrink-0"><input type="number" dir="ltr" className={cn(adminInputClass, 'text-center tabular-nums')} {...props} /></span>
)

const chip = cn('min-h-9 rounded-full border px-3.5 text-sm transition-colors', focusRingClasses)
const chipOn = 'border-accent bg-accent/15 font-medium text-accent'
const chipOff = 'border-primary-text/15 text-primary-text/75 hover:border-accent/50'

const Block = ({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-3.5 rounded-2xl border border-primary-text/10 p-4">
    <h3 className="flex items-center gap-2 text-sm font-bold text-primary-text"><Icon size={17} className="text-accent" aria-hidden />{title}</h3>
    {children}
  </section>
)

/** One answer out of a few, as equal boxes that also fit a phone. */
function Tiles<T extends string>({ value, label, options, onChange }: { value: T; label: string; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('grid gap-2', options.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
      {options.map((o) => {
        const on = o.value === value
        return <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)} className={cn('min-h-11 rounded-xl border px-2 py-1.5 text-center text-sm leading-5 transition-colors', focusRingClasses, on ? chipOn : chipOff)}>{o.label}</button>
      })}
    </div>
  )
}

export function GroupDrawer({ group, start, tiers, onClose, onSaved }: { group: PartnerGroup | null; /** A ready-made start for a new one. */ start?: Start; tiers: Tier[]; onClose: () => void; onSaved: () => void }) {
  const { t, num, lang } = useCT()
  const { busy, run } = useAct(onSaved)
  const [name, setName] = useState(group?.name ?? (start ? t(`groups.start.${start.key}`) : ''))
  const [f, setF] = useState<Form>(formOf(group?.rules ?? start?.rules ?? NO_RULES))
  const [people, setPeople] = useState<PickedPartner[]>(group?.people ?? [])
  const [who, setWho] = useState<{ count: number; members: GroupMember[] } | null>(null)
  const [tried, setTried] = useState(false)
  const set = (patch: Partial<Form>) => setF((old) => ({ ...old, ...patch }))

  const errors = {
    days: badDays(f.days) ? t('groups.badDays') : undefined,
    joined: f.joinedDays !== '' && badDays(f.joinedDays) ? t('groups.badDays') : undefined,
    sales: badAmount(f.salesMin) || badAmount(f.salesMax) ? t('groups.badAmount') : f.salesMin !== '' && f.salesMax !== '' && Number(f.salesMin) > Number(f.salesMax) ? t('groups.badRange') : undefined,
  }
  const valid = !errors.days && !errors.joined && !errors.sales
  const rules: GroupRules = { ...f, days: Number(f.days), joinedDays: number(f.joinedDays), salesMin: number(f.salesMin), salesMax: number(f.salesMax) }
  const key = JSON.stringify(rules)
  const some = hasRule(rules) || people.length > 0
  const body = JSON.stringify({ rules, people: people.map((p) => p._id) })
  /** The period only matters to rules that count something in it. */
  const timed = f.activity === 'selling' || f.activity === 'sleeping' || f.content !== 'any' || f.salesMin !== '' || f.salesMax !== ''

  useEffect(() => {
    if (!valid || !some) return setWho(null)
    const c = new AbortController()
    const id = window.setTimeout(() => {
      previewGroup(JSON.parse(body) as { rules: GroupRules; people: string[] }, c.signal).then((r) => setWho(r.data ?? null)).catch(() => undefined)
    }, 300)
    return () => {
      window.clearTimeout(id)
      c.abort()
    }
  }, [body, valid, some])

  const nameError = tried && name.trim().length < 2 ? t('groups.badName') : undefined
  const save = () => {
    setTried(true)
    if (name.trim().length < 2 || !valid || !some) return
    void run('save', () => saveGroup(group?._id ?? null, { name: name.trim(), rules, people: people.map((p) => p._id) }), t('groups.saved')).then((ok) => ok && onClose())
  }
  const unit = 'flex items-center gap-2 text-sm text-primary-text/70'

  return (
    <Drawer
      open
      width="lg"
      title={group ? t('groups.edit') : t('groups.new')}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-3">
          <div className="flex min-h-8 items-center gap-3 text-sm text-primary-text" aria-live="polite">
            {some && who ? <><AvatarStack people={who.members.slice(0, 5)} total={who.count} /><span>{t('groups.now', { count: who.count, n: num(who.count) })}</span></> : <span className={tried && !some ? 'text-support-error' : 'text-primary-text/70'}>{t(some ? 'groups.counting' : 'groups.noRule')}</span>}
          </div>
          <AdminButton className="w-full" loading={busy === 'save'} onClick={save}>{t('common.save')}</AdminButton>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {!group && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-primary-text">{t('groups.startFrom')}</span>
            <div className="flex flex-wrap gap-2">
              {STARTS.map((s) => {
                const { icon: Icon } = groupLook(s.rules)
                const on = key === JSON.stringify(s.rules)
                return <button key={s.key} type="button" aria-pressed={on} onClick={() => { setF(formOf(s.rules)); setName(t(`groups.start.${s.key}`)) }} className={cn(chip, 'inline-flex items-center gap-2', on ? chipOn : chipOff)}><Icon size={15} aria-hidden />{t(`groups.start.${s.key}`)}</button>
              })}
            </div>
          </div>
        )}
        <AdminField label={t('groups.name')} error={nameError}>
          {({ id }) => <input id={id} className={adminInputClass} maxLength={60} placeholder={t('groups.namePh')} value={name} onChange={(e) => setName(e.target.value)} />}
        </AdminField>

        <Block icon={TrendingUp} title={t('groups.activity')}>
          <Tiles value={f.activity} label={t('groups.activity')} options={(['any', 'selling', 'sleeping', 'never'] as const).map((value) => ({ value, label: t(`groups.activity_${value}`) }))} onChange={(activity) => set({ activity, ...(activity === 'sleeping' || activity === 'never' ? { salesMin: '', salesMax: '' } : {}) })} />
          {(f.activity === 'any' || f.activity === 'selling') && (
            <AdminField label={t('groups.sales')} help={t('groups.salesHelp')} error={errors.sales}>
              {({ id }) => (
                <div className={cn(unit, 'flex-wrap')}>
                  {t('groups.from')}<SmallNumber id={id} min={0} value={f.salesMin} onChange={(e) => set({ salesMin: e.target.value })} />
                  {t('groups.to')}<SmallNumber min={0} aria-label={t('groups.salesMost')} value={f.salesMax} onChange={(e) => set({ salesMax: e.target.value })} />{t('common.egp')}
                </div>
              )}
            </AdminField>
          )}
        </Block>

        <Block icon={Clapperboard} title={t('groups.content')}>
          <Tiles value={f.content} label={t('groups.content')} options={(['any', 'made', 'none'] as const).map((value) => ({ value, label: t(`groups.content_${value}`) }))} onChange={(content) => set({ content })} />
        </Block>

        {timed && (
          <Block icon={CalendarDays} title={t('groups.days')}>
            <div className="flex flex-wrap items-center gap-2">
              {['7', '30', '90'].map((d) => <button key={d} type="button" aria-pressed={f.days === d} onClick={() => set({ days: d })} className={cn(chip, f.days === d ? chipOn : chipOff)}>{t('groups.lastDays', { days: d })}</button>)}
              <span className={unit}><SmallNumber min={1} max={365} aria-label={t('groups.days')} value={f.days} onChange={(e) => set({ days: e.target.value })} />{t('common.days')}</span>
            </div>
            <p role={errors.days ? 'alert' : undefined} className={cn('text-xs leading-5', errors.days ? 'text-support-error' : 'text-secondary-text')}>{errors.days ?? t('groups.daysHelp')}</p>
          </Block>
        )}

        <Block icon={UserRound} title={t('groups.partner')}>
          {tiers.length > 0 && (
            <AdminField label={t('groups.tiers')} help={t('groups.tiersHelp')}>
              {() => (
                <div className="flex flex-wrap gap-2">
                  {tiers.map((x) => {
                    const on = f.tiers.includes(x.key)
                    return <button key={x.key} type="button" aria-pressed={on} onClick={() => set({ tiers: on ? f.tiers.filter((k) => k !== x.key) : [...f.tiers, x.key] })} className={cn(chip, on ? chipOn : chipOff)}>{tierLabel(x, lang)}</button>
                  })}
                </div>
              )}
            </AdminField>
          )}
          <AdminField label={t('groups.joined')} help={t('groups.joinedHelp')} error={errors.joined}>
            {({ id }) => <div className={unit}><SmallNumber id={id} min={1} max={365} value={f.joinedDays} onChange={(e) => set({ joinedDays: e.target.value })} />{t('common.days')}</div>}
          </AdminField>
          <AdminSwitch checked={f.followUp} onChange={(followUp) => set({ followUp })} label={t('groups.followUp')} description={t('groups.followUpHelp')} className="flex-row-reverse justify-between" />
        </Block>

        <Block icon={UserPlus} title={t('groups.people')}>
          <p className="-mt-2 text-xs leading-5 text-secondary-text">{t('groups.peopleHelp')}</p>
          <PartnerPicker value={people} onChange={setPeople} max={500} />
        </Block>
      </div>
    </Drawer>
  )
}
