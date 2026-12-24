// src/api/partnerDash.ts — the partner's own dashboard pages.
import { apiRequest } from '../lib/api'
import { openPrivateFile } from '../lib/openFile'
import type { LoginResponse } from './auth'
import type {
  AccountPayload,
  AccountUpdate,
  ChallengeDetail,
  ChallengesPayload,
  WonPayload,
  HomePayload,
  LevelsPayload,
  MoneyFilter,
  MoneyPayload,
  MoneyRow,
  PartnerBalance,
  PayoutMethod,
  PayoutMethodInput,
} from '../types/partnerDash'
import type { PartnerNotice } from '../types/partnerHub'

const enc = encodeURIComponent

export const getPartnerHome = () => apiRequest<HomePayload>('/partners/me/home', { auth: true })
export const markLevelSeen = () => apiRequest<null>('/partners/me/level-seen', { method: 'POST', auth: true })
export const getPartnerLevels = () => apiRequest<LevelsPayload>('/partners/me/levels', { auth: true })

export const getPartnerMoney = (filter: MoneyFilter, page: number, limit = 12) =>
  apiRequest<MoneyPayload>(`/partners/me/money?filter=${filter}&page=${page}&limit=${limit}`, { auth: true })
export const withdrawMoney = (amount: number, methodId: string) =>
  apiRequest<MoneyRow & { balance: PartnerBalance }>('/partners/me/withdraw', { method: 'POST', auth: true, body: { amount, methodId } })
export const cancelWithdrawal = (id: string) => apiRequest<null>(`/partners/me/withdrawals/${enc(id)}`, { method: 'DELETE', auth: true })
export const openMyReceipt = (id: string) => openPrivateFile(`/partners/me/withdrawals/${enc(id)}/receipt`)
export const addPayoutMethod = (input: PayoutMethodInput) =>
  apiRequest<PayoutMethod>('/partners/me/payout-methods', { method: 'POST', auth: true, body: input })
export const removePayoutMethod = (id: string) => apiRequest<null>(`/partners/me/payout-methods/${enc(id)}`, { method: 'DELETE', auth: true })

export const getPartnerAccount = () => apiRequest<AccountPayload>('/partners/me/account', { auth: true })
export const savePartnerAccount = (patch: AccountUpdate) =>
  apiRequest<AccountPayload>('/partners/me/account', { method: 'PUT', auth: true, body: patch })
export const changePassword = (currentPassword: string, newPassword: string) =>
  apiRequest<LoginResponse>('/auth/change-password', { method: 'POST', auth: true, body: { currentPassword, newPassword } })

export const getPartnerNotice = (id: string) => apiRequest<PartnerNotice>(`/partners/me/notifications/${enc(id)}`, { auth: true })
export const readPartnerNoticeIds = (ids?: string[]) =>
  apiRequest<null>('/partners/me/notifications/read', { method: 'POST', auth: true, body: ids ? { ids } : {} })

export const getPartnerChallenges = () => apiRequest<ChallengesPayload>('/partners/me/challenges', { auth: true })
export const getPartnerWon = (page: number, limit = 10) => apiRequest<WonPayload>(`/partners/me/challenges/won?page=${page}&limit=${limit}`, { auth: true })
export const getPartnerChallenge = (id: string) => apiRequest<ChallengeDetail>(`/partners/me/challenges/${enc(id)}`, { auth: true })
export const markChallengeSeen = () => apiRequest<null>('/partners/me/challenges/seen', { method: 'POST', auth: true })
