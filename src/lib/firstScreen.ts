declare global {
  interface Window {
    /** Set by src/boot/firstScreen.js when it drew the page's first screen before the app started. */
    __firstScreen?: boolean
  }
}

/** The shopper already sees this page's title and photo: the app must not fade them in again. */
export const firstScreenShown = () => typeof window !== 'undefined' && window.__firstScreen === true
