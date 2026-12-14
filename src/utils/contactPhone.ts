// src/utils/contactPhone.ts — mirrors isValidContactPhone in the API (src/utils/phoneNumber.js).

/**
 * 8–15 digits with an optional leading + / 00. An Egyptian mobile (01…, also typed as
 * +20 / 0020 / 020 / 20) must be exactly 11 digits: a digit too many or too few can't be called.
 */
export function isValidContactPhone(value: string): boolean {
  const phone = value.trim().replace(/[\s\-().]/g, '')
  if (!/^(\+|00)?\d{8,15}$/.test(phone)) return false
  const normalized = normalizeContactPhone(phone)
  if (/^01/.test(normalized) && normalized.length !== 11) return false
  return true
}

/**
 * One canonical form per number — mirrors normalizePhone in the API (src/utils/phoneNumber.js).
 * Egyptian numbers → local 01xxxxxxxxx whether typed as +20…, 0020…, 020… or 1xxxxxxxxx;
 * anything else international → + and digits. '' when it isn't a phone (under 8 digits).
 */
export function normalizeContactPhone(value: string | null | undefined): string {
  const raw = String(value ?? '').trim()
  let digits = raw.replace(/\D/g, '')
  if (digits.length < 8) return ''

  const international = raw.startsWith('+') || raw.startsWith('00')
  if (raw.startsWith('00')) digits = digits.slice(2)

  if (digits.startsWith('20') && (international || digits.length >= 11) && digits.length >= 10) {
    const local = digits.slice(2)
    return local.startsWith('0') ? local : `0${local}`
  }
  if (!international && /^0201[0125]\d{8}$/.test(digits)) return digits.slice(2)
  if (!international && /^1[0125]\d{8}$/.test(digits)) return `0${digits}`
  if (international) return digits.length <= 15 ? `+${digits}` : ''
  return digits.length <= 15 ? digits : ''
}

/** Normalised, de-duplicated phones in first-seen order (invalid values dropped). */
export function uniqueContactPhones(values: ReadonlyArray<string | null | undefined>): string[] {
  const seen = new Set<string>()
  for (const value of values) {
    const phone = normalizeContactPhone(value)
    if (phone) seen.add(phone)
  }
  return [...seen]
}
