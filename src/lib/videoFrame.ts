export interface VideoFacts {
  /** False when this browser cannot play the file. */
  playable: boolean
  width: number | null
  height: number | null
  duration: number | null
  /** An early frame as JPEG, shown before the video plays. */
  picture: Blob | null
}

const NOTHING: VideoFacts = { playable: false, width: null, height: null, duration: null, picture: null }
const MAX_WIDTH = 720

/** Read a picked video's size, length and an early frame, without uploading it. */
export function readVideo(file: File): Promise<VideoFacts> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    let facts = NOTHING
    const finish = () => {
      window.clearTimeout(timer)
      video.onloadedmetadata = video.onseeked = video.onerror = null
      video.removeAttribute('src')
      URL.revokeObjectURL(url)
      resolve(facts)
    }
    const timer = window.setTimeout(finish, 10_000)
    video.muted = true
    video.playsInline = true
    video.preload = 'auto'
    video.onerror = finish
    video.onloadedmetadata = () => {
      // Sound without a picture: a codec this browser does not know.
      if (!video.videoWidth) return finish()
      const duration = Number.isFinite(video.duration) ? video.duration : null
      facts = { ...NOTHING, playable: true, width: video.videoWidth, height: video.videoHeight, duration }
      video.currentTime = Math.min(1, (duration ?? 1) / 10)
    }
    video.onseeked = () => {
      const scale = Math.min(1, MAX_WIDTH / video.videoWidth)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(video.videoWidth * scale)
      canvas.height = Math.round(video.videoHeight * scale)
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(
        (picture) => {
          facts = { ...facts, picture }
          finish()
        },
        'image/jpeg',
        0.8,
      )
    }
    video.src = url
  })
}

/** The size of a picked picture. The server looks at the bytes itself, so one the browser cannot open is still sent. */
export async function readPicture(file: File): Promise<VideoFacts> {
  try {
    const picture = await createImageBitmap(file)
    const { width, height } = picture
    picture.close()
    return { ...NOTHING, width, height }
  } catch {
    return NOTHING
  }
}
