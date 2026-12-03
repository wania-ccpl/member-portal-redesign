import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, type RefObject, useRef } from 'react'
import { createPortal } from 'react-dom'
import { EASE } from '@/components/motion'
import { useDialog } from '@/lib/use-dialog'

interface ModalProps {
  open: boolean
  onClose: () => void
  /** accessible name of the dialog */
  label: string
  /** panel class: "dd-panel" (document viewer, details) or "cm-pop" (health card) */
  className: string
  /** focused on open; defaults to the first control in the panel (put the close button first) */
  initialFocus?: RefObject<HTMLElement | null>
  children: ReactNode
}

/** Centred dialog on the prototype's .dd-scrim: scales in, Esc or a click outside the panel closes it. */
export function Modal({ open, onClose, label, className, initialFocus, children }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null)
  useDialog(open, ref, onClose, { initialFocus })

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="dd-scrim"
          onClick={(e) => e.target === e.currentTarget && onClose()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.18 } }}
          exit={{ opacity: 0, transition: { duration: 0.14 } }}
        >
          <motion.div
            ref={ref}
            className={className}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: 0.22, ease: EASE } }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14, ease: EASE } }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
