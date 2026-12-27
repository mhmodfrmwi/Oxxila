// src/utils/userAddress.ts
import type { UserAddress } from '../api/users'
import { isArabicLocale } from './activeLocale'
import { zoneName } from './zoneName'

export function getAddressCityName(address: UserAddress): string {
  if (address.isOther || !address.district?.name) {
    return zoneName(address.governorate?.name)
  }
  return zoneName(address.district.name)
}

export function getAddressLabel(address: UserAddress, fallback = ''): string {
  const label = address.label?.trim()
  return label || fallback
}

export function formatAddressOneLine(address: UserAddress): string {
  const city = getAddressCityName(address)
  const parts = [...new Set([address.addressLine, city, zoneName(address.governorate?.name)])].filter(Boolean)
  return parts.join(isArabicLocale() ? '، ' : ', ')
}

export function findDefaultAddress(addresses: UserAddress[]): UserAddress | null {
  return addresses.find((entry) => entry.isDefault) ?? addresses[0] ?? null
}

export function zoneRefId(ref: { id?: string } | null | undefined): string {
  return String(ref?.id ?? '').trim()
}
