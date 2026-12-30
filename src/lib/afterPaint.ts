/** Lets the browser show the tap first (pressed button, spinner), then continues with the heavy update. */
export const afterPaint = () =>
  new Promise<void>((resolve) => {
    if (document.hidden) return resolve()
    requestAnimationFrame(() => setTimeout(resolve, 0))
  })
