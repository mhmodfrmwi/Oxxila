// A partner sends their original video. Picking the same file again goes on from where it stopped.
import { getVideoUpload, sendVideoPiece, startVideo, type VideoUpload } from '../api/partnerDeliveries'
import { ApiError, type ApiResponse } from './api'
import { isPassing, pause, videoType } from './mediaUploads'

const MAX_WAIT = 30_000

export async function sendVideo(content: string, file: File, onState: (percent: number, waiting: boolean) => void, signal: AbortSignal) {
  const percent = (sent: number) => Math.min(99, Math.floor((sent / file.size) * 100))
  let upload: string | null = null
  let sent = 0
  let piece = 0
  let misses = 0
  for (;;) {
    if (signal.aborted) throw new DOMException('Stopped', 'AbortError')
    try {
      // The start, and after every cut: the server says how much it has.
      if (!piece) {
        const answer: ApiResponse<VideoUpload> = upload ? await getVideoUpload(upload) : await startVideo(content, { name: file.name.slice(0, 200), size: file.size, mime: videoType(file)!, lastModified: file.lastModified })
        const data = answer.data!
        if (data.done) return
        upload = data._id
        sent = data.received
        piece = data.pieceSize
      }
      const from: number = sent
      onState(percent(from), false)
      const result: VideoUpload = await sendVideoPiece(upload!, from, file.slice(from, from + piece), (part) => onState(percent(from + part), false), signal)
      if (result.done) return
      sent = result.received
      misses = 0
    } catch (error) {
      const code = error instanceof ApiError ? error.code : undefined
      if (misses < 5 && (code === 'WRONG_OFFSET' || code === 'UPLOAD_GONE')) {
        if (code === 'UPLOAD_GONE') upload = null
      } else if (isPassing(error)) {
        onState(percent(sent), true)
        await pause(Math.min(1000 * 2 ** misses, MAX_WAIT), signal)
      } else throw error
      misses += 1
      piece = 0
    }
  }
}
