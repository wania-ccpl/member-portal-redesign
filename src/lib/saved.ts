import { useCallback, useSyncExternalStore } from 'react'

/** Hospitals the member saved with the heart, on this device (localStorage), for everyone including visitors. */
const KEY = 'mp-saved-hospitals'
const listeners = new Set<() => void>()
let cache: string | null = null

const read = (): string => {
  if (cache !== null) return cache
  try {
    cache = localStorage.getItem(KEY) ?? '[]'
  } catch {
    cache = '[]'
  }
  return cache
}
const ids = (): string[] => {
  try {
    const v: unknown = JSON.parse(read())
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function toggleSaved(id: string): boolean {
  const list = ids()
  const on = !list.includes(id)
  const next = on ? [...list, id] : list.filter((x) => x !== id)
  cache = JSON.stringify(next)
  try {
    localStorage.setItem(KEY, cache)
  } catch {
    // storage blocked: kept for this visit
  }
  listeners.forEach((l) => l())
  return on
}

/** Whether this hospital is saved, and the toggle. */
export function useSaved(id: string) {
  const raw = useSyncExternalStore(subscribe, read, () => '[]')
  const saved = raw.includes(`"${id}"`)
  const toggle = useCallback(() => toggleSaved(id), [id])
  return { saved, toggle }
}
