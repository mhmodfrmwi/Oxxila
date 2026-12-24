// Ready starting points for a new challenge; every number can be changed.
import type { ChLevel, ChMetric, ChPeriod } from '../../../../types/partnerAdmin'

export interface ChIdea {
  key: string
  period: ChPeriod
  metric: ChMetric
  levels: ChLevel[]
  nameAr: string
  nameEn: string
  descAr: string
  descEn: string
}

export const IDEAS: ChIdea[] = [
  {
    key: 'daily', period: 'day', metric: 'orders', levels: [{ target: 2, rewardType: 'points', value: 50 }],
    nameAr: 'طلبين في اليوم', nameEn: 'Two orders a day', descAr: 'طلبين بكودك في نفس اليوم.', descEn: 'Two orders with your code on the same day.',
  },
  {
    key: 'weekly', period: 'week', metric: 'orders', levels: [{ target: 10, rewardType: 'cash', value: 150 }],
    nameAr: 'أسبوع الـ 10 طلبات', nameEn: 'Ten-order week', descAr: '10 طلبات بكودك من السبت للجمعة.', descEn: 'Ten orders with your code from Saturday to Friday.',
  },
  {
    key: 'customers', period: 'month', metric: 'newCustomers', levels: [{ target: 3, rewardType: 'points', value: 150 }],
    nameAr: '3 عملاء جداد', nameEn: 'Three new customers', descAr: '3 عملاء يشتروا لأول مرة بكودك.', descEn: 'Three people who buy for the first time with your code.',
  },
  {
    key: 'content', period: 'month', metric: 'content', levels: [{ target: 4, rewardType: 'points', value: 300 }],
    nameAr: '4 بوستات من نفسك', nameEn: 'Four posts of your own', descAr: 'نزّل 4 بوستات أو ريلز عن أوكسيلا من غير حملة، والفريق يقبلهم.', descEn: 'Share four posts or reels about Oxxila outside campaigns, and get them approved.',
  },
]
