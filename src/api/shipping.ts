// src/api/shipping.ts
import { apiRequest } from '../lib/api'
import { earlyAnswerOr } from '../lib/earlyAnswers'
import { sortZones, withZoneNames } from '../utils/zoneName'

export interface ShippingCountry {
  _id: string
  name: string
  code: string
}

export interface ShippingGovernorate {
  _id: string
  name: string
  shippingPrice?: number
}

export interface ShippingDistrict {
  _id: string
  name: string
  shippingPrice?: number
}

export interface ShippingZonesResponse {
  hasDistricts: boolean
  shippingPrice?: number
  districts?: ShippingDistrict[]
  other?: { label: string; shippingPrice: number }
}

export interface ResolvedShippingPrice {
  shippingPrice: number
  isOther: boolean
}

export function getShippingCountries() {
  return earlyAnswerOr('/shipping/countries', () => apiRequest<ShippingCountry[]>('/shipping/countries'))
}

export async function getShippingGovernorates(countryId: string) {
  const path = `/shipping/countries/${countryId}/governorates`
  const response = await withZoneNames(earlyAnswerOr(path, () => apiRequest<ShippingGovernorate[]>(path)))
  return { ...response, data: response.data && sortZones(response.data) }
}

export async function getShippingZones(governorateId: string) {
  const response = await withZoneNames(apiRequest<ShippingZonesResponse>(`/shipping/governorates/${governorateId}/zones`))
  const { data } = response
  return { ...response, data: data && { ...data, districts: data.districts && sortZones(data.districts) } }
}

export function resolveShippingPrice(governorateId: string, districtId?: string) {
  const params = new URLSearchParams({ governorateId })
  if (districtId) params.set('districtId', districtId)
  return apiRequest<ResolvedShippingPrice>(`/shipping/resolve?${params.toString()}`)
}
