// src/api/topBar.ts
import { apiRequest } from '../lib/api'
import type {
  TopBarLinkable,
  TopBarLinkedRef,
  TopBarPublic,
  TopBarSettings,
  TopBarSlideAdmin,
  TopBarSlidePayload,
} from '../types/topBar'

/** GET /api/v1/top-bar — public: settings + live slides. */
export const getTopBar = (options?: { signal?: AbortSignal }) =>
  apiRequest<TopBarPublic>('/top-bar', { method: 'GET', signal: options?.signal })

export const getAdminTopBar = (options?: { signal?: AbortSignal }) =>
  apiRequest<{ settings: TopBarSettings; slides: TopBarSlideAdmin[] }>('/top-bar/manage', {
    auth: true,
    signal: options?.signal,
  })

export const updateTopBarSettings = (payload: Partial<TopBarSettings>) =>
  apiRequest<TopBarSettings>('/top-bar/settings', { method: 'PUT', auth: true, body: payload })

export const createTopBarSlide = (payload: TopBarSlidePayload) =>
  apiRequest<TopBarSlideAdmin>('/top-bar/slides', { method: 'POST', auth: true, body: payload })

export const updateTopBarSlide = (id: string, payload: Partial<TopBarSlidePayload>) =>
  apiRequest<TopBarSlideAdmin>(`/top-bar/slides/${encodeURIComponent(id)}`, { method: 'PUT', auth: true, body: payload })

export const deleteTopBarSlide = (id: string) =>
  apiRequest<null>(`/top-bar/slides/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })

export const reorderTopBarSlides = (ids: string[]) =>
  apiRequest<null>('/top-bar/reorder', { method: 'PUT', auth: true, body: { ids } })

/** Which promotions / offers / coupons already have a top-bar slide. */
export const getTopBarLinks = (source: TopBarLinkable, options?: { signal?: AbortSignal }) =>
  apiRequest<TopBarLinkedRef[]>(`/top-bar/links?source=${source}`, { auth: true, signal: options?.signal })

/** The "show in top bar" switch: creates (or removes) the linked slide. */
export const setTopBarLink = (source: TopBarLinkable, ref: string, show: boolean) =>
  apiRequest<{ slideId: string } | null>('/top-bar/links', { method: 'PUT', auth: true, body: { source, ref, show } })
