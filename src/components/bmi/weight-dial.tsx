import { type KeyboardEvent, useEffect, useRef } from 'react'
import { KG_PER_LB, WEIGHT_KG, clamp, kgToLb } from '@/lib/bmi'

/** degrees of dial per unit (kg or lb) */
const DEG = 5
/** px of horizontal drag per unit: the dial's rim moves with the finger */
const PX = 11

/**
 * The weight dial: a half-circle scale that turns under a fixed pointer. Drag sideways (a quick flick keeps it turning
 * and eases to a stop), tap the small buttons, or use the arrow keys. Works in kg (0.5 steps) or lb (1 lb steps).
 */
export function WeightDial({ kg, onChange, unit }: { kg: number; onChange: (kg: number) => void; unit: 'kg' | 'lb' }) {
  const step = unit === 'kg' ? 0.5 : 1
  const value = unit === 'kg' ? kg : kgToLb(kg)
  const toKg = (u: number) => clamp(unit === 'kg' ? u : u * KG_PER_LB, WEIGHT_KG.min, WEIGHT_KG.max)
  const snap = (u: number) => Math.round(u / step) * step

  // live value while dragging / gliding, so tiny moves are not lost to rounding
  const live = useRef(value)
  const drag = useRef<{ x: number; t: number; v: number } | null>(null)
  const glide = useRef(0)
  useEffect(() => {
    if (!drag.current && !glide.current) live.current = value
  }, [value])
  useEffect(() => () => cancelAnimationFrame(glide.current), [])

  const push = (u: number) => {
    live.current = unit === 'kg' ? toKg(u) : kgToLb(toKg(u))
    onChange(toKg(snap(live.current)))
  }

  const onKey = (e: KeyboardEvent) => {
    const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: 5, PageDown: -5 }[e.key]
    if (d) {
      e.preventDefault()
      push(snap(value) + d)
    }
  }

  // ticks within the visible half of the dial
  const lo = Math.floor(value) - 20
  const hi = Math.ceil(value) + 20
  const marks = []
  for (let v = lo; v <= hi; v++) {
    if (v <= 0) continue
    const a = (v - value) * DEG
    if (Math.abs(a) > 84) continue
    const major = v % 5 === 0
    marks.push(
      <g key={v} transform={`rotate(${a} 160 168)`}>
        <line x1="160" y1={major ? 32 : 38} x2="160" y2="50" className={major ? 'bmi-tick is-major' : 'bmi-tick'} />
        {major && (
          <text x="160" y="72" textAnchor="middle" className={`bmi-dial-num${Math.abs(v - value) < 0.75 ? ' is-on' : ''}`}>
            {v}
          </text>
        )}
      </g>
    )
  }

  return (
    <div className="bmi-dial">
      <svg
        viewBox="0 0 320 170"
        className="bmi-dial-svg"
        role="slider"
        tabIndex={0}
        aria-label="Weight"
        aria-valuemin={unit === 'kg' ? WEIGHT_KG.min : Math.round(kgToLb(WEIGHT_KG.min))}
        aria-valuemax={unit === 'kg' ? WEIGHT_KG.max : Math.round(kgToLb(WEIGHT_KG.max))}
        aria-valuenow={snap(value)}
        aria-valuetext={`${snap(value)} ${unit === 'kg' ? 'kilograms' : 'pounds'}`}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          cancelAnimationFrame(glide.current)
          glide.current = 0
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, t: performance.now(), v: 0 }
          live.current = value
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) return
          const now = performance.now()
          const du = -(e.clientX - d.x) / PX
          d.v = du / Math.max(1, now - d.t) // units per ms
          d.x = e.clientX
          d.t = now
          push(live.current + du)
        }}
        onPointerUp={() => {
          const d = drag.current
          drag.current = null
          if (!d || Math.abs(d.v) < 0.01 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
          // a flick keeps turning and slows down
          let v = d.v
          let last = performance.now()
          const tick = (now: number) => {
            const dt = now - last
            last = now
            v *= Math.pow(0.994, dt)
            push(live.current + v * dt)
            glide.current = Math.abs(v) > 0.002 ? requestAnimationFrame(tick) : 0
          }
          glide.current = requestAnimationFrame(tick)
        }}
      >
        <path d="M24 168A136 136 0 0 1 296 168" className="bmi-dial-face" />
        {marks}
        <line x1="160" y1="16" x2="160" y2="54" className="bmi-dial-line" />
        <path d="M160 14l-8 -12h16z" className="bmi-dial-pointer" />
      </svg>
      <div className="bmi-dial-steps">
        <button type="button" className="bmi-step" onClick={() => push(snap(value) - step)} aria-label={`${step} ${unit} less`}>
          −
        </button>
        <button type="button" className="bmi-step" onClick={() => push(snap(value) + step)} aria-label={`${step} ${unit} more`}>
          +
        </button>
      </div>
    </div>
  )
}
