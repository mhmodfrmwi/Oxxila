// The campaign form's state: an empty form, a form from a saved campaign.
import type { Audience, Bilingual, CampaignFull, CampaignKind, ContentType, ProductRef } from '../../../../types/partnerWorkAdmin'
import { COVER_FOR } from './covers'
import { toLocalInput, type PickedPartner } from './helpers'

export interface Form {
  kind: CampaignKind
  titleAr: string
  titleEn: string
  descAr: string
  descEn: string
  goalAr: string
  goalEn: string
  dos: Bilingual[]
  donts: Bilingual[]
  coverImage: string
  exampleUrl: string
  types: ContentType[]
  count: string
  minSeconds: string
  maxSeconds: string
  metric: 'orders' | 'sales'
  target: string
  days: string
  boostProducts: ProductRef[]
  extraRate: string
  budget: string
  /** The limit of a content or sales campaign; '' = none. */
  budgetCash: string
  budgetUnits: string
  places: string
  withBundle: boolean
  cash: string
  bundle: { product: ProductRef; qty: string }[]
  audience: Audience
  minTier: string
  partners: PickedPartner[]
  /** Empty: opens as soon as it is approved. */
  openAt: string
  applyUntil: string
  resultAt: string
  shipAt: string
  startsAt: string
  endsAt: string
}

const asRef = (p: ProductRef | string): ProductRef => (typeof p === 'string' ? { _id: p, nameAr: p } : p)

export function emptyForm(kind: CampaignKind = 'content'): Form {
  return {
    kind,
    titleAr: '', titleEn: '', descAr: '', descEn: '', goalAr: '', goalEn: '',
    dos: [], donts: [], coverImage: COVER_FOR[kind], exampleUrl: '',
    types: ['reel'], count: '1', minSeconds: '', maxSeconds: '',
    metric: 'orders', target: '', days: '7',
    boostProducts: [], extraRate: '5', budget: '', budgetCash: '', budgetUnits: '',
    places: '', withBundle: false, cash: '', bundle: [],
    audience: 'all', minTier: '', partners: [],
    openAt: '', applyUntil: '', resultAt: '', shipAt: '', startsAt: '', endsAt: '',
  }
}

export function fromCampaign(c: CampaignFull): Form {
  return {
    kind: c.kind,
    titleAr: c.titleAr ?? '', titleEn: c.titleEn ?? '', descAr: c.descAr ?? '', descEn: c.descEn ?? '', goalAr: c.goalAr ?? '', goalEn: c.goalEn ?? '',
    dos: (c.dos ?? []).map((x) => ({ ar: x.ar, en: x.en })),
    donts: (c.donts ?? []).map((x) => ({ ar: x.ar, en: x.en })),
    coverImage: c.coverImage ?? '', exampleUrl: c.exampleUrl ?? '',
    types: c.content?.types ?? ['reel'], count: String(c.content?.count ?? 1),
    minSeconds: c.content?.minSeconds ? String(c.content.minSeconds) : '', maxSeconds: c.content?.maxSeconds ? String(c.content.maxSeconds) : '',
    metric: c.sales?.metric ?? 'orders', target: c.sales ? String(c.sales.target) : '', days: String(c.sales?.days ?? 7),
    boostProducts: (c.boost?.products ?? []).map(asRef), extraRate: String(c.boost?.extraRate ?? 5), budget: c.boost?.budget != null ? String(c.boost.budget) : '',
    budgetCash: c.budget?.cash != null ? String(c.budget.cash) : '', budgetUnits: c.budget?.units != null ? String(c.budget.units) : '',
    places: c.places != null ? String(c.places) : '',
    withBundle: (c.reward?.bundle ?? []).length > 0,
    cash: c.reward?.cash ? String(c.reward.cash) : '',
    bundle: (c.reward?.bundle ?? []).map((b) => ({ product: asRef(b.product), qty: String(b.qty) })),
    audience: c.audience ?? 'all', minTier: c.minTier ?? '',
    partners: (c.partners ?? []).map((p) => (typeof p === 'string' ? { _id: p, name: p } : { _id: p._id, name: p.name ?? p._id, code: p.code })),
    openAt: toLocalInput(c.openAt), applyUntil: toLocalInput(c.applyUntil), resultAt: toLocalInput(c.resultAt), shipAt: toLocalInput(c.shipAt),
    startsAt: toLocalInput(c.startsAt), endsAt: toLocalInput(c.endsAt),
  }
}
