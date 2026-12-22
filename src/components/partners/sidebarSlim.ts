import { STORAGE_KEYS } from '../../config/storage'

/** Whether this device keeps the dashboard's sidebar as icons only. The loading frame reads it too, so nothing jumps. */
export function isSidebarSlim() {
  try {
    return localStorage.getItem(STORAGE_KEYS.partnerSidebarSlim) === '1'
  } catch {
    return false
  }
}

export function saveSidebarSlim(slim: boolean) {
  try {
    localStorage.setItem(STORAGE_KEYS.partnerSidebarSlim, slim ? '1' : '0')
  } catch {
    /* storage blocked: the choice lasts until the page closes */
  }
}
