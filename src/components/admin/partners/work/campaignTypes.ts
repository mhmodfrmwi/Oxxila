// The four kinds of campaign on the admin campaigns page, with ready examples that fill the form.
import { BadgePercent, Lightbulb, Target, Video, type LucideIcon } from 'lucide-react'
import { ADMIN_PARTNER_CAMPAIGN_NEW_PATH, ADMIN_PARTNER_PR_NEW_PATH } from '../../../../config/routes'
import type { CampaignKind } from '../../../../types/partnerWorkAdmin'
import { emptyForm, type Form } from './campaignFormModel'

export type CampaignType = CampaignKind | 'pitch'

export const CAMPAIGN_TYPES: { key: CampaignType; icon: LucideIcon; tile: string }[] = [
  { key: 'content', icon: Video, tile: 'bg-violet-500/12 text-violet-500' },
  { key: 'sales', icon: Target, tile: 'bg-support-success/12 text-support-success' },
  { key: 'boost', icon: BadgePercent, tile: 'bg-sky-500/12 text-sky-500' },
  { key: 'pitch', icon: Lightbulb, tile: 'bg-support-warning/12 text-support-warning' },
]

/** Titles are what partners see, so each example carries both languages. */
const EXAMPLES: Record<CampaignKind, { key: string; form: Partial<Form> }[]> = {
  content: [
    {
      key: 'beforeAfter',
      form: {
        titleAr: 'قبل وبعد', titleEn: 'Before and after',
        descAr: 'صوّر الفرق بعد ما تستخدم المنتج كام يوم.', descEn: 'Film the difference after using the product for a few days.',
        types: ['reel'], count: '1',
        dos: [{ ar: 'نفس الإضاءة في الصورتين', en: 'Same light in both shots' }],
        donts: [{ ar: 'من غير فلاتر على البشرة', en: 'No skin filters' }],
      },
    },
    {
      key: 'weekRoutine',
      form: {
        titleAr: 'روتين أسبوع', titleEn: 'A week of routine',
        descAr: 'ستوري كل يوم وانت بتستخدم المنتج.', descEn: 'One story a day while you use the product.',
        types: ['story'], count: '7',
      },
    },
    {
      key: 'review',
      form: {
        titleAr: 'رأيي في المنتج', titleEn: 'My honest review',
        descAr: 'قول رأيك بصراحة بعد التجربة.', descEn: 'Share your honest opinion after trying it.',
        types: ['reel', 'post'], count: '1',
      },
    },
  ],
  sales: [
    {
      key: 'orders10',
      form: {
        titleAr: '10 طلبات في أسبوعين', titleEn: '10 orders in two weeks',
        descAr: 'وصّل 10 طلبات بكودك وخد المكافأة.', descEn: 'Reach 10 orders with your code and get the reward.',
        metric: 'orders', target: '10', days: '14',
      },
    },
    {
      key: 'sales5000',
      form: {
        titleAr: 'مبيعات 5000 ج.م في شهر', titleEn: '5,000 EGP in a month',
        descAr: 'وصّل مبيعات كودك لـ 5000 ج.م في 30 يوم.', descEn: 'Bring your code to 5,000 EGP of sales in 30 days.',
        metric: 'sales', target: '5000', days: '30',
      },
    },
  ],
  boost: [
    {
      key: 'newProduct',
      form: {
        titleAr: 'عمولة أعلى على الجديد', titleEn: 'Extra commission on new products',
        descAr: '5% زيادة على عمولتك في المنتجات الجديدة.', descEn: '5% on top of your commission on new products.',
        extraRate: '5',
      },
    },
    {
      key: 'weekend',
      form: {
        titleAr: 'ويك إند العمولة', titleEn: 'Commission weekend',
        descAr: '10% زيادة على عمولتك في الويك إند.', descEn: '10% on top of your commission this weekend.',
        extraRate: '10',
      },
    },
  ],
}

/** Example keys shown under a type. */
export const examplesOf = (type: CampaignType) => (type === 'pitch' ? [] : EXAMPLES[type].map((x) => x.key))

/** Where "new" goes for a type, with an example filled in when one was chosen. */
export function newCampaignPath(type: CampaignType, example?: string) {
  if (type === 'pitch') return ADMIN_PARTNER_PR_NEW_PATH
  return `${ADMIN_PARTNER_CAMPAIGN_NEW_PATH}?${new URLSearchParams({ kind: type, ...(example ? { example } : {}) })}`
}

/** The form a "new campaign" link asks for (unknown values fall back to an empty content form). */
export function formFromLink(params: URLSearchParams): Form {
  const asked = params.get('kind')
  const kind: CampaignKind = asked === 'sales' || asked === 'boost' ? asked : 'content'
  const example = EXAMPLES[kind].find((x) => x.key === params.get('example'))
  return { ...emptyForm(kind), ...example?.form }
}
