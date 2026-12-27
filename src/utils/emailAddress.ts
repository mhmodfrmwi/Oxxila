// Misspelled providers, caught while the address is being typed. The server checks again (src/utils/emailAddress.js).
const TYPOS: Record<string, string[]> = {
  'gmail.com': ['gamil.com', 'gmial.com', 'gmai.com', 'gmil.com', 'gmal.com', 'gmali.com', 'gmaill.com', 'gnail.com', 'gmail.co', 'gmail.con', 'gmail.cm', 'gmail.om', 'gmail.cpm', 'gmail.comm', 'gmail.net', 'gimail.com', 'gemail.com', 'gmsil.com'],
  'yahoo.com': ['yaho.com', 'yahooo.com', 'yhoo.com', 'yahoo.con', 'yahoo.co', 'yahho.com'],
  'hotmail.com': ['hotmial.com', 'hotmai.com', 'hotmil.com', 'hotmail.con', 'hotmail.co', 'hotamil.com'],
  'outlook.com': ['outlok.com', 'outlook.con', 'outloo.com', 'outlook.co'],
  'icloud.com': ['icloud.con', 'iclod.com', 'icoud.com', 'icloud.co'],
}

/** Without the invisible marks a copied address often carries. */
export const cleanEmail = (value: string) => value.normalize('NFKC').replace(/[\p{Cf}\p{Mn}\s]/gu, '').toLowerCase()

/** The address they most likely meant, or null. */
export function suggestEmail(value: string): string | null {
  const [local, domain] = cleanEmail(value).split('@')
  const right = Object.keys(TYPOS).find((d) => TYPOS[d].includes(domain))
  return local && right ? `${local}@${right}` : null
}
