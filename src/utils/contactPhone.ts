// src/utils/contactPhone.ts — mirrors isValidContactPhone in the API (src/utils/phoneNumber.js).

/**
 * 8–15 digits with an optional leading + / 00. An Egyptian mobile (01…, also typed as
 * +20 / 0020 / 020 / 20) must be exactly 11 digits: a digit too many or too few can't be called.
 */
export function isValidContactPhone(value: string): boolean {
  const phone = value.trim().replace(/[\s\-().]/g, '')
  if (!/^(\+|00)?\d{8,15}$/.test(phone)) return false

  let digits = phone.replace(/\D/g, '')
  const international = phone.startsWith('+') || phone.startsWith('00')
  if (phone.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('20') && (international || digits.length >= 11) && digits.length >= 10) {
    digits = digits.slice(2)
    if (!digits.startsWith('0')) digits = `0${digits}`
  } else if (!international && /^0201[0125]\d{8}$/.test(digits)) {
    digits = digits.slice(2)
  } else if (!international && /^1[0125]\d{8}$/.test(digits)) {
    digits = `0${digits}`
  }
  if (/^01/.test(digits) && digits.length !== 11) return false
  return true
}
