// src/types/adminPermissions.ts

export const ADMIN_TAB_KEYS = [
  'dashboard',
  'reports',
  'products',
  'productCosts',
  'categories',
  'brands',
  'subcategories',
  'orders',
  'customers',
  'reviews',
  'shipping',
  'returns',
  'promotions',
  'loyalty',
  'partners',
  'partnerContent',
  'partnerPayouts',
  'partnerTransfers',
  'knowledge',
  'faqs',
  'settings',
  'roles',
  'websiteContent',
] as const

/** Tabs split out of another tab: a role saved before the split keeps the access it had (same rule as the API). */
export const TAB_PARENT: Partial<Record<string, 'loyalty' | 'partners' | 'partnerPayouts'>> = {
  partners: 'loyalty',
  partnerContent: 'loyalty',
  partnerPayouts: 'loyalty',
  partnerTransfers: 'partnerPayouts',
  knowledge: 'partners',
}

export type AdminTabKey = (typeof ADMIN_TAB_KEYS)[number]

export type AdminCrudAction = 'create' | 'read' | 'update' | 'delete'

export type AdminTabPermissions = Record<AdminCrudAction, boolean>

export type AdminPermissionsMap = Record<AdminTabKey, AdminTabPermissions>

export interface ApiAdminRole {
  _id: string
  name: string
  slug: string
  description?: string
  isSystem?: boolean
  permissions: AdminPermissionsMap
}

export interface ApiAdminRoleTabMeta {
  key: AdminTabKey
  label: string
}
