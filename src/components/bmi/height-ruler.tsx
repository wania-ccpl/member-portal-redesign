import { type KeyboardEvent, type PointerEvent, useRef } from 'react'
import { HEIGHT_CM, clamp, cmToFtIn } from '@/lib/bmi'

/**
 * The vertical height ruler beside the figure: drag (or tap) anywhere on it, or use the arrow keys. It shares the
 * stage's scale: `cm * pxPerCm` above the floor (`floor` px from the bottom), so the line from the figure's head
 * meets the right mark. Ticks every cm (labels every 10 cm, or every foot in ft mode).
 */
export function HeightRuler({
  cm,
  onChange,
  unit,
  pxPerCm,
  floor,
  height,
}: {
  cm: number
  onChange: (cm: number) => void
  unit: 'cm' | 'ft'
  pxPerCm: number
  floor: number
  height: number
}) {
  const ref = useRef<SVGSVGElement>(null)
  const yOf = (v: number) => height - floor - v * pxPerCm
  const set = (v: number) => onChange(clamp(Math.round(v), HEIGHT_CM.min, HEIGHT_CM.max))
  const fromPointer = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    set((r.bottom - floor * (r.height / height) - e.clientY) / (r.height / height) / pxPerCm)
  }
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]
    if (step) {
      e.preventDefault()
      set(cm + step)
    }
  }

  const ticks = []
  const top = Math.floor((height - floor) / pxPerCm)
  for (let v = 40; v <= top; v++) {
    const label = unit === 'cm' ? v % 10 === 0 : Math.round((v / 30.48) * 100) % 100 === 0
    const major = v % 10 === 0 || label
    if (!major && v % 2) continue
    const y = yOf(v)
    ticks.push(<line key={v} x1={major ? 8 : 22} x2="34" y1={y} y2={y} className={major ? 'bmi-tick is-major' : 'bmi-tick'} />)
    if (label) ticks.push(<text key={`t${v}`} x="38" y={y + 4} className="bmi-tick-label">{unit === 'cm' ? v : `${Math.round(v / 30.48)} ft`}</text>)
  }
  const { ft, in: inch } = cmToFtIn(cm)

  return (
    <svg
      ref={ref}
      className="bmi-ruler"
      viewBox={`0 0 72 ${height}`}
      role="slider"
      tabIndex={0}
      aria-label="Height"
      aria-valuemin={HEIGHT_CM.min}
      aria-valuemax={HEIGHT_CM.max}
      aria-valuenow={Math.round(cm)}
      aria-valuetext={unit === 'cm' ? `${Math.round(cm)} centimetres` : `${ft} feet ${inch} inches`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        fromPointer(e)
      }}
      onPointerMove={(e) => e.buttons && fromPointer(e)}
      onKeyDown={onKey}
    >
      {ticks}
      <circle cx="34" cy={yOf(cm)} r="5" className="bmi-ruler-knob" />
    </svg>
  )
}
