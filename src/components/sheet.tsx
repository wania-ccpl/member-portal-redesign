import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { type CSSProperties, type PointerEvent, type ReactNode, type RefObject, useRef } from 'react'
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

/**
 * Bottom sheet, as the prototype's #claim-sheet: slides up, Esc / scrim / close button dismiss it, and so does dragging
 * it down by its handle or title (far enough, or with a flick); a short drag springs back.
 */
export function Sheet({ open, onClose, label, title, headStyle, initialFocus, children }: SheetProps) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const drag = useDragControls()
  useDialog(open, ref, onClose, { initialFocus: initialFocus ?? closeRef })
  // the drag starts on the handle or the title row, never on a button there (the close button stays a button)
  const grab = (e: PointerEvent) => {
    if (!(e.target as Element).closest('button, a, input, select')) drag.start(e)
  }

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
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 1 }}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose()
            }}
          >
            <div className="sheet-grab" onPointerDown={grab} />
            <div className="sheet-head cs-head" style={headStyle} onPointerDown={grab}>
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
