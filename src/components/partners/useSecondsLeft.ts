import { useEffect, useState } from 'react'

/** Seconds left that tick down on the client; `secondsLeft` is what the server said at load time. */
export function useSecondsLeft(seconds: number): number {
  const [loadedAt] = useState(() => Date.now())
  const [now, setNow] = useState(loadedAt)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 20_000)
    return () => window.clearInterval(id)
  }, [])
  return Math.max(0, seconds - Math.floor((now - loadedAt) / 1000))
}
