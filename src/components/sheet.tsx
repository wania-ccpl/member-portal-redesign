import { AnimatePresence, motion } from 'motion/react'
import { type CSSProperties, type ReactNode, type RefObject, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/components/icon'
import { useDialog } from '@/lib/use-dialog'

interface SheetProps {
  open: boolean
  onClose: () => void
  /** accessible name of the dialog, e.g. "Claim details for Ayesha Ahmed" */
  label: string
  /** left side of the head row, before the close button (prototype .cs-head content) */
  title: ReactNode
  headStyle?: CSSProperties
  /** focused on open; defaults to the close button */
  initialFocus?: RefObject<HTMLElement | null>
  /** body and foot of the sheet (e.g. .cs-body and .cs-foot, or .sp-search and .sopts) */
  children: ReactNode
}

const SLIDE = [0.2, 0.85, 0.2, 1] as const

/** Bottom sheet, as the prototype's #claim-sheet: slides up, Esc / scrim / close button dismiss it. */
export function Sheet({ open, onClose, label, title, headStyle, initialFocus, children }: SheetProps) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  useDialog(open, ref, onClose, { initialFocus: initialFocus ?? closeRef })

  return createPortal(
    <AnimatePresence>
      {open && (
        <div>
          <motion.div
            className="sheet-scrim open"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.25 } }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
          />
          <motion.div
            ref={ref}
            className="sheet cs open"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={{ y: '102%' }}
            animate={{ y: 0, transition: { duration: 0.3, ease: SLIDE } }}
            exit={{ y: '102%', transition: { duration: 0.2, ease: SLIDE } }}
          >
            <div className="sheet-grab" />
            <div className="sheet-head cs-head" style={headStyle}>
              {title}
              <button ref={closeRef} className="cs-x" onClick={onClose} aria-label="Close">
                <Icon name="close" size={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
