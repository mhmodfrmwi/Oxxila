// src/utils/listEditing.ts

/** Returns a copy of the list with the item at `from` moved to `to` (no-op when out of range). */
export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items
  const next = [...items]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

let keySeed = 0

/** Stable React key for a list item created in the dashboard. */
export const nextListKey = (prefix: string) => `${prefix}-${(keySeed += 1)}`

/** True when a required text is missing or shorter than `min` characters. */
export const isMissingText = (value: string, min = 1) => value.trim().length < min
