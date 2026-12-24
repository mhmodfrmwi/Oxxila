// Opens a file that needs the sign-in header in a new tab.
import { API_BASE_URL } from '../config/api'
import { ApiError, getAccessToken } from './api'

export async function openPrivateFile(path: string) {
  // The tab opens with the click itself: after the download the browser would block it.
  const tab = window.open('', '_blank')
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { headers: { Authorization: `Bearer ${getAccessToken() ?? ''}` }, credentials: 'include' })
    if (!response.ok) throw new ApiError('Unable to open the file.', response.status)
    const url = URL.createObjectURL(await response.blob())
    if (tab) tab.location.href = url
    else window.location.assign(url)
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (error) {
    tab?.close()
    throw error
  }
}
