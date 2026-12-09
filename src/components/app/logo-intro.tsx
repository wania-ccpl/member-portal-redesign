import { useId, useRef } from 'react'
import '@/styles/logo-intro.css'

/**
 * The animated Crescent Care logo (5 seconds, plays once, holds the last frame), drawn in SVG, no images:
 *   0 - 1.3s    the green crescent (the "C") grows and turns into place
 *   1.1 - 2.4s  the red hand slides in from the top left, the blue hand from the bottom right
 *   2.6 - 3.5s  the hands nudge towards each other and back (they cradle it), the crescent beats once and a thin
 *               green ring goes out
 *   3.3 - 4.4s  the name, then the tagline, fade up
 * Each shape sits in two groups, one for its entrance and one for the cradle / beat, so the two animations never
 * override each other. Light and dark colours come from CSS variables (logo-intro.css); with reduced motion the
 * finished logo shows at once. Drop it into any page as a hero or a loading screen; `replay` adds a Replay button.
 */
export function LogoIntro({
  name = 'Crescent Care',
  tagline = 'Care, in every hand.',
  replay = true,
  className = '',
}: {
  name?: string
  tagline?: string
  replay?: boolean
  className?: string
}) {
  const id = useId().replace(/:/g, '')
  const box = useRef<HTMLDivElement>(null)

  // replay: take the animations off, force a reflow, and put them back, so they start again from the beginning
  const again = () => {
    const el = box.current
    if (!el) return
    el.classList.remove('is-playing')
    void el.offsetWidth
    el.classList.add('is-playing')
  }

  return (
    <div ref={box} className={`li is-playing ${className}`} role="img" aria-label={`${name}: ${tagline}`}>
      <svg className="li-svg" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1f8a4c" />
            <stop offset="1" stopColor="#14502b" />
          </linearGradient>
          {/* the bite out of the right side that turns the disc into a crescent */}
          <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <rect width="200" height="200" fill="#fff" />
            <circle cx="115" cy="100" r="36" fill="#000" />
          </mask>
        </defs>

        <g className="li-ring">
          <circle cx="97" cy="100" r="44" fill="none" strokeWidth="2" />
        </g>
        <g className="li-moon">
          <g className="li-moon-beat">
            <circle cx="97" cy="100" r="44" fill={`url(#${id}-g)`} mask={`url(#${id}-m)`} />
          </g>
        </g>
        <g className="li-red">
          <g className="li-red-hug">
            <path d="M20 64C40 30 85 8 120 10C150 12 170 24 178 36C184 46 176 56 166 52C140 37 110 30 85 32C60 36 38 50 20 64Z" />
          </g>
        </g>
        <g className="li-blue">
          <g className="li-blue-hug">
            <path d="M22 140C30 170 70 192 110 190C135 189 155 172 168 150C150 162 125 170 100 168C75 166 55 152 44 132C38 122 20 126 22 140Z" />
          </g>
        </g>
      </svg>

      <div className="li-name">{name}</div>
      <div className="li-tag">{tagline}</div>

      {replay && (
        <button type="button" className="li-replay" onClick={again}>
          Replay
        </button>
      )}
    </div>
  )
}
