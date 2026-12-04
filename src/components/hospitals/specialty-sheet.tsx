import { useRef, useState, type RefObject } from 'react'
import { Icon } from '@/components/icon'
import { Sheet } from '@/components/sheet'
import { findSpecs } from './hospitals'
import { SearchBox } from './parts'

interface SpecialtySheetProps {
  open: boolean
  onClose: () => void
  /** key of the chosen specialty, '' for none */
  value: string
  onPick: (key: string) => void
}

/** Booking: specialty picker with search; fits phones and searches problems too, e.g. "back pain" (prototype specPicker). */
export function SpecialtySheet({ open, onClose, value, onPick }: SpecialtySheetProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <Sheet
      open={open}
      onClose={onClose}
      label="Choose a specialty"
      title={<b className="cs-name">Choose a specialty</b>}
      headStyle={{ alignItems: 'center' }}
      initialFocus={inputRef}
    >
      <SpecList inputRef={inputRef} value={value} onPick={onPick} />
    </Sheet>
  )
}

// mounted only while the sheet is open, so the search starts empty each time
function SpecList({ inputRef, value, onPick }: Omit<SpecialtySheetProps, 'open' | 'onClose'> & { inputRef: RefObject<HTMLInputElement | null> }) {
  const [q, setQ] = useState('')
  const list = findSpecs(q)
  return (
    <>
      <div className="sp-search">
        <SearchBox
          className="h-search"
          value={q}
          onChange={setQ}
          placeholder="Search specialty or problem"
          label="Search specialty or problem"
          inputRef={inputRef}
        />
      </div>
      <div className="sopts" role="listbox" aria-label="Choose a specialty">
        {list.length ? (
          list.map(([key, title, about]) => (
            <button key={key} type="button" className="sopt sp-opt" role="option" aria-selected={value === key} onClick={() => onPick(key)}>
              <span className="sp-val">
                <b>{title}</b>
                <span>{about}</span>
              </span>
              {value === key && <Icon name="tick" size={16} />}
            </button>
          ))
        ) : (
          <p className="small muted" style={{ padding: '12px 14px' }}>
            No specialty matches that search.
          </p>
        )}
      </div>
    </>
  )
}
