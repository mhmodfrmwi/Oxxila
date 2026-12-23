// src/utils/adminPermissions.ts
import type { AuthUser } from '../api/auth'
import { allNavLeaves, findNavLeaf, leafPermissions } from '../components/admin/config/adminNav'
import {
  ADMIN_TAB_KEYS,
  TAB_PARENT,
  type AdminCrudAction,
  type AdminPermissionsMap,
  type AdminTabKey,
  type AdminTabPermissions,
  type ApiAdminRole,
} from '../types/adminPermissions'

export const SUPER_ADMIN_SLUG = 'super-admin'

export const emptyCrud = (): AdminTabPermissions => ({
  create: false,
  read: false,
  update: false,
  delete: false,
})

const fullCrud = (): AdminTabPermissions => ({
  create: true,
  read: true,
  update: true,
  delete: true,
})

export function buildFullPermissions(): AdminPermissionsMap {
  return Object.fromEntries(
    ADMIN_TAB_KEYS.map((key) => [key, fullCrud()]),
  ) as AdminPermissionsMap
}

export function normalizePermissions(input?: Partial<AdminPermissionsMap>): AdminPermissionsMap {
  const src = input ?? {}
  const out = {} as AdminPermissionsMap

  for (const key of ADMIN_TAB_KEYS) {
    const parent = TAB_PARENT[key]
    const row = src[key] ?? (parent ? src[parent] ?? src[TAB_PARENT[parent] as AdminTabKey] : undefined)
    out[key] = {
      create: Boolean(row?.create),
      read: Boolean(row?.read),
      update: Boolean(row?.update),
      delete: Boolean(row?.delete),
    }
  }

  return out
}

export function isSuperAdminRole(role: ApiAdminRole | null | undefined): boolean {
  if (!role) return false
  return Boolean(role.isSystem) || role.slug === SUPER_ADMIN_SLUG
}

export function resolveAdminPermissions(user: AuthUser | null): AdminPermissionsMap | null {
  if (!user || user.role?.toLowerCase() !== 'admin') return null
  if (!user.adminRole) return buildFullPermissions()
  if (isSuperAdminRole(user.adminRole)) return buildFullPermissions()
  return normalizePermissions(user.adminRole.permissions)
}

export function can(
  permissions: AdminPermissionsMap | null,
  tab: AdminTabKey,
  action: AdminCrudAction,
): boolean {
  if (!permissions) return false
  return Boolean(permissions[tab]?.[action])
}

export function canReadTab(
  permissions: AdminPermissionsMap | null,
  tab: AdminTabKey,
): boolean {
  return can(permissions, tab, 'read')
}

/** RBAC tabs for an admin path, any of which opens it; from the nav tree (most specific route wins). */
export function resolveAdminTabsFromPath(pathname: string): AdminTabKey[] {
  const leaf = findNavLeaf(pathname)
  return leaf ? leafPermissions(leaf) : []
}

/** Path segments two routes share from the start (`/admin/partners/x` vs `/admin/partners` = 2). */
function sharedSegments(a: string, b: string): number {
  const x = a.split('/').filter(Boolean)
  const y = b.split('/').filter(Boolean)
  let n = 0
  while (n < x.length && n < y.length && x[n] === y[n]) n += 1
  return n
}

/**
 * Nav route the admin may open (super-admin-only routes skipped). With `near`, the allowed route
 * closest to it wins (a denied partners page falls back to the partners overview, not the
 * first item of the sidebar); otherwise the first allowed route.
 */
export function firstAllowedAdminPath(
  permissions: AdminPermissionsMap | null,
  near?: string,
): string | null {
  if (!permissions) return null
  let best: string | null = null
  let bestScore = -1
  for (const leaf of allNavLeaves()) {
    if (leaf.superAdminOnly || !leaf.permission) continue
    if (!leafPermissions(leaf).some((tab) => canReadTab(permissions, tab))) continue
    const score = near ? sharedSegments(near, leaf.to) : 0
    if (score > bestScore) {
      best = leaf.to
      bestScore = score
    }
  }
  return best
}
