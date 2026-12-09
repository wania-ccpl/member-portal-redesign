import { useEffect, useState } from 'react'

/** the gauge spans BMI 15 to 40 over 180 degrees */
const MIN = 15
const MAX = 40
const BANDS: { from: number; to: number; cls: string }[] = [
  { from: 15, to: 18.5, cls: 'is-under' },
  { from: 18.5, to: 23, cls: 'is-healthy' },
  { from: 23, to: 27.5, cls: 'is-over' },
  { from: 27.5, to: 40, cls: 'is-obese' },
]

const angleOf = (bmi: number) => ((Math.min(MAX, Math.max(MIN, bmi)) - MIN) / (MAX - MIN)) * 180 - 90

function point(bmi: number, r: number) {
  const a = ((angleOf(bmi) - 90) * Math.PI) / 180
  return { x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) }
}

function arc(from: number, to: number, r: number) {
  const a = point(from, r)
  const b = point(to, r)
  return `M${a.x} ${a.y}A${r} ${r} 0 0 1 ${b.x} ${b.y}`
}

/**
 * A half-circle in the four bands (lib/bmi BANDS). The needle sweeps in from the left on first show, then follows the BMI with a
 * small overshoot (CSS transition around the hub at 100,100).
 */
export function BmiGauge({ bmi }: { bmi: number }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(id)
  }, [])

  return (
    <svg viewBox="0 0 200 108" className="bmi-gauge" aria-hidden="true">
      {BANDS.map((b) => (
        <path key={b.cls} d={arc(b.from + 0.25, b.to - 0.25, 76)} className={`bmi-gauge-band ${b.cls}`} />
      ))}
      {[18.5, 23, 27.5].map((v) => {
        const p = point(v, 100)
        return (
          <text key={v} x={p.x} y={p.y + 3} textAnchor="middle" className="bmi-gauge-label">
            {v}
          </text>
        )
      })}
      <path d="M100 100L95.5 94L100 40L104.5 94Z" className="bmi-gauge-needle" style={{ transform: `rotate(${shown ? angleOf(bmi) : -90}deg)` }} />
      <circle cx="100" cy="100" r="7" className="bmi-gauge-hub" />
    </svg>
  )
}
