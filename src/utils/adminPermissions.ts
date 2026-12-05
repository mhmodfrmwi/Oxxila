// src/utils/adminPermissions.ts
import type { AuthUser } from '../api/auth'
import { allNavLeaves, findNavLeaf } from '../components/admin/config/adminNav'
import {
  ADMIN_TAB_KEYS,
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
    const row = src[key]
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

/** RBAC tab for an admin path, derived from the nav tree (most specific route wins). */
export function resolveAdminTabFromPath(pathname: string): AdminTabKey | null {
  return findNavLeaf(pathname)?.permission ?? null
}

/** First nav route the admin may open (super-admin-only routes skipped). */
export function firstAllowedAdminPath(permissions: AdminPermissionsMap | null): string | null {
  if (!permissions) return null
  for (const leaf of allNavLeaves()) {
    if (leaf.superAdminOnly || !leaf.permission) continue
    if (canReadTab(permissions, leaf.permission)) return leaf.to
  }
  return null
}
