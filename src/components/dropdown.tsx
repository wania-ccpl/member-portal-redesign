/*
  Dropdown: the portal's one way to choose from a list. Same look as claims "Search in": a button that opens a card of
  rows (icon tile, title, small line, a tick on the chosen one). Arrow keys, Home/End, Enter, Escape; a click outside
  closes it. Use it instead of <select>. In a <Field>, spread the control props on it (`<Dropdown {...p} />`), and give
  it a `name` to send its value with a native form.
*/
import { AnimatePresence, motion } from 'motion/react'
import { type KeyboardEvent, forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from 'react'
import { Icon } from '@/components/icon'
import { dropdownMotion } from '@/components/motion'
import '@/styles/dropdown.css'

type IconName = Parameters<typeof Icon>[0]['name']

export interface DropdownOption {
  value: string
  label: string
  /** the small line under the title */
  sub?: string
  icon?: IconName
  /** a heading the option sits under (options with the same group must be next to each other) */
  group?: string
}

interface DropdownProps {
  options: DropdownOption[]
  value: string
  onChange: (value: string) => void
  /** shown while nothing is chosen */
  placeholder?: string
  /** the small heading at the top of the open list */
  heading?: string
  /** icon for options that have none, and on the button */
  icon?: IconName
  id?: string
  name?: string
  disabled?: boolean
  /** a compact rounded button for filter bars (no form field look) */
  pill?: boolean
  className?: string
  'aria-label'?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

export const Dropdown = forwardRef<HTMLButtonElement, DropdownProps>(function Dropdown(
  { options, value, onChange, placeholder = 'Select…', heading, icon = 'list', id, name, disabled, pill, className, ...aria },
  ref,
) {
  const [open, setOpen] = useState(false)
  const [up, setUp] = useState(false)
  const [right, setRight] = useState(false)
  const [at, setAt] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const uid = useId()
  useImperativeHandle(ref, () => trigger.current!)
  const cur = options.find((o) => o.value === value)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])
  useEffect(() => {
    if (!open) return
    list.current?.focus({ preventScroll: true })
    list.current?.querySelector('.is-at')?.scrollIntoView({ block: 'nearest' })
  }, [open])
  useEffect(() => {
    if (open) list.current?.querySelector('.is-at')?.scrollIntoView({ block: 'nearest' })
  }, [at, open])

  const show = () => {
    if (disabled || !options.length) return
    const r = trigger.current!.getBoundingClientRect()
    // open upward when the list would run off the bottom of the screen and there is more room above
    setUp(innerHeight - r.bottom < 340 && r.top > innerHeight - r.bottom)
    // and from the right edge when it would run off the screen's right side
    setRight(r.left + 300 > innerWidth && r.right - 300 > 0)
    setAt(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const close = () => {
    setOpen(false)
    trigger.current?.focus()
  }
  const choose = (v: string) => {
    onChange(v)
    close()
  }
  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1
    const go: Record<string, number> = { ArrowDown: Math.min(last, at + 1), ArrowUp: Math.max(0, at - 1), Home: 0, End: last }
    if (e.key in go) {
      e.preventDefault()
      setAt(go[e.key]!)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(options[at]!.value)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'Tab') setOpen(false)
  }

  return (
    <div className={`dd${pill ? ' is-pill' : ''}${className ? ` ${className}` : ''}`} ref={box}>
      <button
        ref={trigger}
        id={id}
        type="button"
        className={`dd-btn${pill ? '' : ' input'}${open ? ' is-open' : ''}${cur ? '' : ' is-empty'}`}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={aria['aria-invalid']}
        aria-describedby={aria['aria-describedby']}
        aria-label={aria['aria-label'] ? `${aria['aria-label']}: ${cur?.label ?? placeholder}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !open) {
            e.preventDefault()
            show()
          }
        }}
      >
        {pill && <Icon name={cur?.icon ?? icon} size={15} />}
        <span className="dd-val">{cur?.label ?? placeholder}</span>
        <Icon name="chevd" size={16} className="dd-chev" />
      </button>
      {name && <input type="hidden" name={name} value={value} />}
      <AnimatePresence>
        {open && (
          <motion.div className={`dd-pop${up ? ' is-up' : ''}${right ? ' is-right' : ''}`} {...dropdownMotion}>
            {heading && <span className="dd-h">{heading}</span>}
            <ul
              ref={list}
              role="listbox"
              tabIndex={-1}
              aria-label={aria['aria-label'] ?? heading}
              aria-activedescendant={`${uid}-${at}`}
              onKeyDown={onListKey}
            >
              {options.map((o, i) => (
                <li key={o.value} role="presentation">
                  {o.group && o.group !== options[i - 1]?.group && <span className="dd-g">{o.group}</span>}
                  <div
                    id={`${uid}-${i}`}
                    role="option"
                    aria-selected={o.value === value}
                    className={`dd-opt${i === at ? ' is-at' : ''}`}
                    onPointerEnter={() => setAt(i)}
                    onClick={() => choose(o.value)}
                  >
                    <span className="dd-ico">
                      <Icon name={o.icon ?? icon} size={16} />
                    </span>
                    <span className="dd-text">
                      <b>{o.label}</b>
                      {o.sub && <small>{o.sub}</small>}
                    </span>
                    {o.value === value && <Icon name="tick" size={16} className="dd-tick" />}
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

