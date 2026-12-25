// Wording, dates, file checks and errors of the deliveries pages (phase 5).
import type { TFunction } from 'i18next'
import { ApiError } from '../../../lib/api'
import type { ContentFormat, ContentStatus, DeliveryState, TaskCard } from '../../../types/partnerDeliveries'
import { isArabic } from '../../../utils/partnerDash'

/** Day and month in Cairo time. */
export const cairoDay = (value: string | null | undefined, language: string) =>
  value
    ? new Intl.DateTimeFormat(isArabic(language) ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).format(new Date(value))
    : ''

/** Limits of the backend settings (the defaults; the server checks again). */
export const LIMITS_MB = { video: 200, image: 15, screenshot: 10 } as const

export type PickKind = 'story' | 'screenshot' | 'photo'

const IMAGE = /\.(jpe?g|png|webp|heic|heif)$/i
const VIDEO = /\.(mp4|mov|webm)$/i
export const isImageFile = (file: File) => file.type.startsWith('image/') || (!file.type && IMAGE.test(file.name))
const isVideoFile = (file: File) => file.type.startsWith('video/') || (!file.type && VIDEO.test(file.name))

/** The error code a file would get from the server, found early. */
export function checkFile(file: File, kind: PickKind): 'BAD_FILE_TYPE' | 'FILE_TOO_BIG' | null {
  const image = isImageFile(file)
  const video = isVideoFile(file)
  if (kind === 'story' ? !image && !video : !image) return 'BAD_FILE_TYPE'
  const limit = kind === 'story' ? (video ? LIMITS_MB.video : LIMITS_MB.image) : LIMITS_MB.screenshot
  return file.size > limit * 1024 * 1024 ? 'FILE_TOO_BIG' : null
}

/** Narrower than any phone's screen: the words in it cannot be read. */
const MIN_SHOT_WIDTH = 640

/** A picture the browser cannot open (an iPhone's HEIC) is let through: the team sees it. */
export async function shotTooSmall(file: File) {
  try {
    const picture = await createImageBitmap(file)
    const small = picture.width < MIN_SHOT_WIDTH
    picture.close()
    return small
  } catch {
    return false
  }
}

export const fileSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`)

const CODES = [
  'BAD_LINK', 'SCREENSHOT_REQUIRED', 'FILE_REQUIRED', 'NOTE_REQUIRED', 'TASK_NOT_OPEN', 'FILE_TOO_BIG', 'BAD_FILE_TYPE', 'DISK_FULL', 'ALREADY_EXTENDED', 'TOO_LATE',
  'PROBLEM_OPEN', 'NOT_RECEIVED', 'BAD_STATE', 'TASK_REQUIRED', 'SUSPENDED', 'TAB_OFF', 'BAD_UPLOAD', 'NOT_FOUND', 'NOT_PARTNER', 'FILE_SAVED', 'POST_SHOT', 'ACCOUNTS_REQUIRED',
] as const

/** A friendly line for an API error of the deliveries endpoints. */
export function deliveryError(t: TFunction<'hub'>, error: unknown): string {
  if (!(error instanceof ApiError)) return t('errors.network')
  if (error.statusCode === 429) return t('pErr.TOO_MANY')
  if (error.code === 'DUPLICATE_LINK') return t(error.details?.mine === true ? 'deliv.err.DUPLICATE_MINE' : 'deliv.err.DUPLICATE_OTHER')
  if (error.statusCode === 413) return t('deliv.err.FILE_TOO_BIG')
  const code = CODES.find((c) => c === error.code)
  if (code) return t(`deliv.err.${code}`)
  return error.statusCode === 400 ? t('pErr.invalid') : t('errors.general')
}

export const contentLabel = (t: TFunction<'hub'>, format: ContentFormat) => t(`deliv.format.${format}`)

export const isOpenState = (state: DeliveryState) => state === 'due' || state === 'late' || state === 'changes' || state === 'in_review'

/** Tasks a content of this format can be sent to. */
export const tasksFor = (tasks: TaskCard[], format: ContentFormat) => tasks.filter((x) => isOpenState(x.delivery.state) && x.required.anyOf.includes(format))

export const stateTone = (state: DeliveryState): 'ok' | 'wa' | 'gr' | 'no' | undefined => {
  switch (state) {
    case 'done': return 'ok'
    case 'late': case 'changes': return 'no'
    case 'due': case 'in_review': return 'wa'
    case 'paused': case 'waiting_product': case 'missed': case 'quit': case 'cancelled': return 'gr'
  }
}

export const contentTone = (status: ContentStatus): 'ok' | 'wa' | 'gr' | 'no' | undefined =>
  status === 'approved' ? 'ok' : status === 'changes' ? 'no' : status === 'in_review' || status === 'awaiting_partner' ? 'wa' : 'gr'

export const urlHost = (url: string | null) => {
  if (!url) return ''
  try {
    return new URL(url).host.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** "باقي 9 أيام" / "آخر يوم" / "فات الميعاد". */
export function leftText(t: TFunction<'hub'>, card: Pick<TaskCard['delivery'], 'daysLeft' | 'state'>) {
  if (card.daysLeft === null) return ''
  if (card.daysLeft < 0 || card.state === 'late') return t('deliv.overdue')
  return card.daysLeft === 0 ? t('pWork.lastDay') : t('pWork.daysLeft', { count: card.daysLeft })
}
