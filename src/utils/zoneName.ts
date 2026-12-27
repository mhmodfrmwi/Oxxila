// Arabic names of governorates and districts. The API knows them in English only (the courier's own
// names), so orders keep the English one and pages show the Arabic. A zone added later in the
// dashboard shows as it was typed there.
import { isArabicLocale } from './activeLocale'

let names: Record<string, string> = {}
let loading: Promise<void> | undefined

function loadNames(): Promise<void> {
  if (!isArabicLocale()) return Promise.resolve()
  loading ??= import('../i18n/locales/ar/zones.json').then(
    (file) => {
      names = file.default
    },
    () => {
      loading = undefined // offline for a moment: English names now, another try next time
    },
  )
  return loading
}

/** For requests whose answer holds zone names: resolves once the names can be shown in Arabic too. */
export async function withZoneNames<T>(request: Promise<T>): Promise<T> {
  const [response] = await Promise.all([request, loadNames()])
  return response
}

export function zoneName(name: string | null | undefined): string {
  const value = name?.trim() ?? ''
  return isArabicLocale() ? (names[value] ?? value) : value
}

/** In the order of the names on screen. */
export function sortZones<T extends { name: string }>(zones: T[]): T[] {
  const locale = isArabicLocale() ? 'ar' : 'en'
  return [...zones].sort((a, b) => zoneName(a.name).localeCompare(zoneName(b.name), locale, { numeric: true }))
}
