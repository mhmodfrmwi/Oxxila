import type { ApiResponse } from './api'

declare global {
  interface Window {
    /** Set by src/boot/earlyCheckout.js: answers asked for before the app started, by API path; null when one failed. */
    __earlyAnswers?: Record<string, Promise<ApiResponse<unknown> | null>>
  }
}

/** The early answer to this question, once; without one, `ask` goes to the API as usual. */
export async function earlyAnswerOr<T>(path: string, ask: () => Promise<ApiResponse<T>>): Promise<ApiResponse<T>> {
  const early = window.__earlyAnswers?.[path]
  if (early) delete window.__earlyAnswers![path]
  return ((await early) as ApiResponse<T> | null | undefined) ?? ask()
}
