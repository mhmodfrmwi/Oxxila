import { useState } from 'react'

/** The time the page was drawn; keeps `Date.now()` out of render. */
export const useNow = () => useState(() => Date.now())[0]
