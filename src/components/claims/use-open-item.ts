import { useState } from 'react'

/**
 * What a sheet or modal shows, and whether it is open. Closing keeps the item, so the content stays in place
 * while the dialog animates out.
 */
export function useOpenItem<T>() {
  const [item, setItem] = useState<T | null>(null)
  const [open, setOpen] = useState(false)
  return {
    item,
    open,
    show: (v: T) => {
      setItem(v)
      setOpen(true)
    },
    close: () => setOpen(false),
  }
}

export type OpenItem<T> = ReturnType<typeof useOpenItem<T>>
