// src/api/auth.ts
import { apiRequest } from '../lib/api'
import type { ApiAdminRole } from '../types/adminPermissions'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: string
  adminRole?: ApiAdminRole
  phone?: string
  /** Canonical profile photo from API (uploaded image, else OAuth photo). */
  avatar?: string
  /**
   * Temporary OAuth picture (e.g. JWT `picture`) used only until profile hydrate.
   * Cleared once `getUserProfile` / login response provides the real avatar.
   */
  provisionalAvatar?: string
  storeCreditBalance?: number
  /** Signed in with the temporary password from the partner email: must choose their own first. */
  mustChangePassword?: boolean
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  phone: string
  /** Invite code from `?ref=` (attributes the signup to the inviter). */
  ref?: string
  locale?: 'ar' | 'en'
}

export interface LoginResponse {
  accessToken: string
  user: AuthUser
}

export interface ResetPasswordPayload {
  newPassword: string
  confirmPassword: string
}

export function login(payload: LoginPayload) {
  return apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    body: payload,
    // Store httpOnly refresh cookie for later /auth/refresh.
  })
}

export function register(payload: RegisterPayload) {
  return apiRequest<{ user: AuthUser }>('/auth/register', {
    method: 'POST',
    body: payload,
  })
}

/** `portal: 'partners'` makes the emailed link open the partner page instead of the store one. */
export function forgotPassword(email: string, portal?: 'partners') {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: { email, portal },
  })
}

/** Replaces the temporary password from the partner email. Other sessions are signed out. */
export function setFirstPassword(newPassword: string) {
  return apiRequest<LoginResponse>('/auth/first-password', {
    method: 'POST',
    auth: true,
    body: { newPassword },
  })
}

export function resetPassword(token: string, payload: ResetPasswordPayload) {
  return apiRequest(`/auth/reset-password/${token}`, {
    method: 'POST',
    body: payload,
  })
}

export function logout() {
  return apiRequest('/auth/logout', {
    method: 'POST',
    auth: true,
  })
}

export function getMe() {
  return apiRequest<AuthUser>('/auth/me', { auth: true })
}

export function refreshAccessToken() {
  return apiRequest<{ accessToken: string }>('/auth/refresh', {
    method: 'POST',
  })
}
