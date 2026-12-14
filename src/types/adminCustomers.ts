// src/types/adminCustomers.ts

/** Quick tabs on the customers page (presets of the filters below; see API utils/customerQuery.js). */
export type AdminCustomersSegmentTab =
  | 'all'
  | 'activeToday'
  | 'orderedToday'
  | 'new'
  | 'ordered'
  | 'noOrders'
  | 'repeat'
  | 'partners'
  | 'noPhone'
  | 'inactive'

/** Extra filters in the filter bar ('' = any). */
export interface AdminCustomersAdvancedFilters {
  orders: '' | 'none' | 'any' | 'repeat'
  lastOrder: '' | 'today' | '7d' | '30d' | '90d' | 'over90d'
  activity: '' | 'today' | '7d' | '30d' | 'never'
  registered: '' | 'today' | '7d' | '30d' | '90d'
  phone: '' | 'with' | 'without'
}

export type AdminCustomersSort =
  | '-createdAt'
  | 'createdAt'
  | '-orders'
  | '-ordersValue'
  | '-totalPaid'
  | '-lastOrder'
  | '-lastActiveAt'
  | 'name'

export interface AdminCustomerStatsKpi {
  value: number
  trend: number | null
  trendLabel: string | null
  newThisMonth?: number | null
}

export interface AdminCustomerStats {
  totalCustomers: AdminCustomerStatsKpi
  averageLtv: AdminCustomerStatsKpi
  /** Customers per quick tab. */
  segments: Partial<Record<AdminCustomersSegmentTab, number>>
}

export interface ApiAdminCustomerStats {
  totalCustomers?: {
    value?: number
    newThisMonth?: number
    trendLabel?: string
    trend?: number
  }
  averageLtv?: {
    value?: number
    trend?: number
    trendLabel?: string
  }
  segments?: Partial<Record<AdminCustomersSegmentTab, number>>
}

export interface AdminCustomerRow {
  id: string
  name: string
  email: string
  phone: string | null
  /** Every number on file, primary first. */
  phones: string[]
  avatar: string | null
  initials: string
  active: boolean
  role: string
  createdAt: string
  ordersCount: number | null
  /** totalPaid / totalSpend from API */
  totalSpend: number | null
  /** Value of all non-cancelled orders (COD included before it is collected). */
  ordersValue: number | null
  lastActiveAt: string | null
  isPartner: boolean
  lastOrderAt: string | null
}

/** Raw user from GET /api/v1/users (admin). */
export interface ApiAdminCustomer {
  _id: string
  name?: string
  email?: string
  phone?: string
  /** Every phone the customer has used (orders, addresses, profile), normalised. */
  phones?: string[]
  avatar?: string
  role?: string
  active?: boolean
  storeCreditBalance?: number
  createdAt?: string
  updatedAt?: string
  addresses?: ApiAdminCustomerAddress[]
  orders?: number
  totalPaid?: number
  totalSpend?: number
  lastOrder?: string | null
  ordersValue?: number
  lastActiveAt?: string | null
  partner?: { isPartner?: boolean }
}

export interface ApiAdminCustomerAddress {
  _id?: string
  label?: string
  governorate?: { id?: string; name?: string }
  district?: { id?: string; name?: string } | null
  addressLine?: string
  isOther?: boolean
  isDefault?: boolean
}

/** Normalized detail model for the customer details drawer. */
export interface AdminCustomerDetail {
  id: string
  name: string
  email: string | null
  phone: string | null
  /** All contact numbers on file, account phone first. */
  phones: string[]
  avatar: string | null
  initials: string
  active: boolean
  role: string
  storeCreditBalance: number
  createdAt: string | null
  addresses: AdminCustomerAddress[]
  ordersCount: number | null
  totalSpend: number | null
  lastOrderAt: string | null
}

export interface AdminCustomerAddress {
  id: string
  label: string | null
  line: string
  isDefault: boolean
}

export interface AdminCustomersListParams {
  page?: number
  limit?: number
  sort?: string
  keyword?: string
  /** Restrict to storefront customers. */
  role?: 'user' | 'admin'
  /** Account active flag (`active=true|false`). */
  active?: boolean
  segment?: AdminCustomersSegmentTab
  orders?: string
  lastOrder?: string
  activity?: string
  registered?: string
  phone?: string
}

/** Fields accepted by POST /api/v1/users (customers always use role `user`). */
export interface AdminCustomerCreateFields {
  name: string
  email: string
  password: string
  phone?: string
  role: 'user'
  active?: boolean
}

/** Fields accepted by PUT /api/v1/users/:id (password/role stripped server-side). */
export interface AdminCustomerUpdateFields {
  name?: string
  email?: string
  phone?: string
  active?: boolean
}

export interface AdminCustomerFormValues {
  name: string
  email: string
  phone: string
  password: string
  active: boolean
}

export type AdminCustomerFormErrors = Partial<
  Record<keyof AdminCustomerFormValues, string>
>
