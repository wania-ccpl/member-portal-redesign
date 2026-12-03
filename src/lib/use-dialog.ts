import { type RefObject, useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

let locks = 0
// Open dialogs, innermost last: only the innermost answers Esc and Tab.
const stack: object[] = []

/**
 * Dialog behaviour shared by the drawer, sheets and modals: focus moves in (to `initialFocus` or the first
 * control), Tab stays inside, Esc closes, focus returns to whatever opened it, and the page behind stops
 * scrolling (`lockScroll`). Active while `open` is true.
 */
export function useDialog(
  open: boolean,
  ref: RefObject<HTMLElement | null>,
  onClose: () => void,
  { initialFocus, lockScroll = true }: { initialFocus?: RefObject<HTMLElement | null>; lockScroll?: boolean } = {},
) {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    const box = ref.current
    const target = initialFocus?.current ?? box?.querySelector<HTMLElement>(FOCUSABLE) ?? box
    target?.focus({ preventScroll: true })

    if (lockScroll && locks++ === 0) document.body.style.overflow = 'hidden'
    const me = {}
    stack.push(me)

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return
      if (e.key === 'Escape') {
        close.current()
        return
      }
      if (e.key !== 'Tab' || !box) return
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const first = items[0]!
      const last = items[items.length - 1]!
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(me), 1)
      if (lockScroll && --locks === 0) document.body.style.overflow = ''
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [open, ref, initialFocus, lockScroll])
}
