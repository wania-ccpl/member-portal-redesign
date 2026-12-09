/*
  Small flat illustrations for the guest Home tiles (laptops): a soft round backdrop, white shapes with a deep sage
  outline, sage and sand accents. Plain inline SVG in the site palette (no images to download, no gradients); the
  colours come from CSS variables on .art, so dark mode only swaps the variables.
*/
import { type ReactNode, useLayoutEffect, useRef } from 'react'

export type ArtName =
  | 'hospital'
  | 'near'
  | 'pharmacy'
  | 'emergency'
  | 'bmi'
  | 'vaccine'
  | 'tips'
  | 'vitals'
  | 'appointment'
  | 'doctor'
  | 'discount'
  | 'history'
  | 'join'
  | 'corporate'
  // benefits (Utilization)
  | 'bed'
  | 'ipd-family'
  | 'ipd-parents'
  | 'opd'
  | 'critical'
  | 'maternity'
  | 'dental'
  | 'optical'
  | 'cover'
  // health records (My Health folders)
  | 'rec-lab'
  | 'rec-rx'
  | 'rec-discharge'
  | 'rec-report'
  | 'rec-invoice'

const heart = (x: number, y: number) =>
  `M${x} ${y + 5}s-5-3-5-6.5a2.6 2.6 0 0 1 5-1 2.6 2.6 0 0 1 5 1c0 3.5-5 6.5-5 6.5z`

const ART: Record<ArtName, ReactNode> = {
  /* health records: each a sheet of paper with what makes it that kind of record */
  'rec-lab': (
    <>
      <rect className="p" x="14" y="12" width="36" height="50" rx="5" />
      <path className="sa" d="M21 24h22M21 31h22M21 38h12" />
      <path className="p" d="M51 30v11l-9 15a3.4 3.4 0 0 0 2.9 5.2h20.2a3.4 3.4 0 0 0 2.9-5.2L59 41V30z" />
      <path d="M48.5 30h13" />
      <path className="a ns" d="M46.2 52h19.6l2.2 3.7a2.4 2.4 0 0 1-2.1 3.6H46.1a2.4 2.4 0 0 1-2.1-3.6z" />
      <circle className="b" cx="55" cy="46" r="1.8" />
    </>
  ),
  'rec-rx': (
    <>
      <rect className="p" x="14" y="12" width="38" height="50" rx="5" />
      <path className="sa w3" d="M22 22v14M22 22h6a4 4 0 0 1 0 8h-6M27 30l8 8M35 30l-8 8" />
      <path className="sa" d="M22 46h22M22 53h14" />
      <g transform="rotate(-35 60 50)">
        <rect className="p" x="50" y="44" width="22" height="12" rx="6" />
        <path className="b" d="M61 44h5a6 6 0 0 1 0 12h-5z" />
        <path d="M61 44v12" />
      </g>
    </>
  ),
  'rec-discharge': (
    <>
      <rect className="p" x="14" y="12" width="38" height="50" rx="5" />
      <rect className="a" x="24" y="8" width="18" height="8" rx="3" />
      <path className="sa" d="M21 26h24M21 33h24M21 40h14" />
      <circle className="b" cx="56" cy="54" r="11" />
      <path className="sp" d="M51.5 54.5l3.3 3.3 6.2-6.8" />
    </>
  ),
  'rec-report': (
    <>
      <path className="p" d="M19 12h26l12 12v38a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5V17a5 5 0 0 1 5-5z" />
      <path className="c" d="M45 12v9a3 3 0 0 0 3 3h9" />
      <path className="sa" d="M22 32h8l3-6 4 12 3-6h9" />
      <path className="sa" d="M22 47h26M22 54h16" />
    </>
  ),
  'rec-invoice': (
    <>
      <path className="p" d="M16 10h34v52l-5.7-4-5.6 4-5.7-4-5.7 4-5.6-4-5.7 4z" />
      <path className="sa" d="M23 21h20M23 28h20M23 35h12" />
      <circle className="b" cx="56" cy="50" r="11" />
      <path className="sp" d="M56 44v12M59.5 46.5h-5a2.2 2.2 0 0 0 0 4.4h3a2.2 2.2 0 0 1 0 4.4h-5.5" />
    </>
  ),
  hospital: (
    <>
      <path d="M14 62h52" />
      <rect className="p" x="20" y="30" width="40" height="32" rx="3" />
      <rect className="p" x="30" y="17" width="20" height="15" rx="3" />
      <path className="sa" d="M40 20.5v8M36 24.5h8" />
      <rect className="c" x="25" y="36" width="7" height="6" rx="1.5" />
      <rect className="c" x="48" y="36" width="7" height="6" rx="1.5" />
      <rect className="c" x="25" y="47" width="7" height="6" rx="1.5" />
      <rect className="c" x="48" y="47" width="7" height="6" rx="1.5" />
      <path className="a" d="M35 62V51a5 5 0 0 1 10 0v11" />
      <path className="b" d="M61 7a7 7 0 0 1 7 7c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 7-7z" />
      <circle className="p" cx="61" cy="14" r="2.5" />
    </>
  ),
  near: (
    <>
      <path className="p" d="M13 28l15-6 22 6 15-6v34l-15 6-22-6-15 6z" />
      <path d="M28 22v34M50 28v34" />
      <path className="dash" d="M19 50c7-1 9-9 17-9s9 8 17 2" />
      <path className="a" d="M50 11a9 9 0 0 1 9 9c0 7-9 15-9 15s-9-8-9-15a9 9 0 0 1 9-9z" />
      <circle className="p" cx="50" cy="20" r="3.5" />
    </>
  ),
  pharmacy: (
    <>
      <rect className="p" x="15" y="30" width="25" height="32" rx="5" />
      <rect className="a" x="13" y="22" width="29" height="9" rx="2.5" />
      <rect className="c" x="20.5" y="39" width="14" height="14" rx="2" />
      <path className="sa" d="M27.5 42.5v7M24 46h7" />
      <path className="p" d="M51 17v35a5.5 5.5 0 0 0 11 0V17z" />
      <path d="M48 17h17" />
      <path className="b" d="M51 36h11v16a5.5 5.5 0 0 1-11 0z" />
      <circle className="p" cx="55" cy="45" r="1.6" />
      <circle className="p" cx="58.5" cy="50" r="1.2" />
    </>
  ),
  emergency: (
    <>
      <path d="M17 19l2.5 3.5M27 15.5v4.5M37 19l-2.5 3.5" />
      <rect className="b" x="22" y="23" width="10" height="7" rx="2" />
      <rect className="p" x="9" y="30" width="37" height="24" rx="3" />
      <path className="p" d="M46 36h10l9 9v9H46z" />
      <path className="c" d="M49 39.5h6l5.5 5.5H49z" />
      <path className="sa w3" d="M27.5 35.5v13M21 42h13" />
      <circle className="p" cx="21" cy="56" r="5.5" />
      <circle className="p" cx="55" cy="56" r="5.5" />
      <circle className="a ns" cx="21" cy="56" r="2" />
      <circle className="a ns" cx="55" cy="56" r="2" />
    </>
  ),
  bmi: (
    <>
      <rect className="p" x="14" y="27" width="48" height="36" rx="9" />
      <path className="c" d="M26 43a12 12 0 0 1 24 0z" />
      <path className="sa" d="M38 43l7-8" />
      <circle className="a" cx="38" cy="43" r="2.2" />
      <ellipse className="c" cx="30" cy="54" rx="4.5" ry="3" />
      <ellipse className="c" cx="46" cy="54" rx="4.5" ry="3" />
      <circle className="b" cx="62" cy="20" r="10" />
      <path className="p" d={heart(62, 17.5)} />
    </>
  ),
  vaccine: (
    <>
      <path className="c" d="M40 11l20 7v14c0 13-9 22-20 28-11-6-20-15-20-28V18z" />
      <g transform="rotate(-45 40 40)">
        <path d="M24 40h-6M18 35v10M54 40h11" />
        <rect className="p" x="24" y="35" width="30" height="10" rx="2" />
        <rect className="a ns" x="37" y="37.5" width="15" height="5" rx="1" />
        <path d="M30 35v3.5M34 35v3.5" />
      </g>
    </>
  ),
  tips: (
    <>
      <path className="p" d="M11 25c9-3 19-2 29 3v35c-10-5-20-6-29-3z" />
      <path className="p" d="M69 25c-9-3-19-2-29 3v35c10-5 20-6 29-3z" />
      <path className="a ns" d="M25.5 48s-7-4-7-9a3.5 3.5 0 0 1 7-1.5 3.5 3.5 0 0 1 7 1.5c0 5-7 9-7 9z" />
      <path className="sa" d="M46 37h15M46 43h15M46 49h10" />
      <path className="b" d="M61 7l2.2 5.3 5.3 2.2-5.3 2.2L61 22l-2.2-5.3-5.3-2.2 5.3-2.2z" />
    </>
  ),
  vitals: (
    <>
      <rect className="p" x="24" y="10" width="31" height="55" rx="6" />
      <rect className="c" x="28.5" y="17" width="22" height="39" rx="2" />
      <path d="M36.5 13.5h6" />
      <path className="sa" d="M29.5 38h5l3-7 4 13 3-7h5" />
      <circle className="b" cx="60" cy="56" r="10" />
      <path className="p" d={heart(60, 53.5)} />
    </>
  ),
  appointment: (
    <>
      <rect className="p" x="11" y="20" width="43" height="40" rx="6" />
      <path className="a" d="M11 26a6 6 0 0 1 6-6h31a6 6 0 0 1 6 6v6H11z" />
      <path d="M21 15v9M44 15v9" />
      <rect className="c ns" x="18" y="38" width="6" height="5" rx="1" />
      <rect className="c ns" x="28" y="38" width="6" height="5" rx="1" />
      <rect className="a ns" x="38" y="38" width="6" height="5" rx="1" />
      <rect className="c ns" x="18" y="48" width="6" height="5" rx="1" />
      <rect className="c ns" x="28" y="48" width="6" height="5" rx="1" />
      <rect className="c ns" x="38" y="48" width="6" height="5" rx="1" />
    </>
  ),
  doctor: (
    <>
      <rect className="p" x="9" y="17" width="51" height="36" rx="5" />
      <rect className="c" x="13" y="21" width="43" height="28" rx="2" />
      <path className="p" d="M24 49c0-7 4.5-10.5 10.5-10.5S45 42 45 49z" />
      <path d="M31.5 39.5l3 5 3-5" />
      <circle className="p" cx="34.5" cy="31" r="5.5" />
      <path d="M30 53v5h9v-5M23 60h23" />
      <circle className="a" cx="62" cy="18" r="10" />
      <path className="sp" d="M62 13v10M57 18h10" />
    </>
  ),
  discount: (
    <>
      <path className="p" d="M15 44l25-25h21v21L36 65z" />
      <circle className="c" cx="52.5" cy="28.5" r="3.5" />
      <circle className="a ns" cx="33" cy="41" r="3" />
      <circle className="a ns" cx="43" cy="51" r="3" />
      <path className="sa" d="M31 53l14-14" />
      <circle className="b" cx="62" cy="59" r="9" />
      <circle cx="62" cy="59" r="4.5" />
    </>
  ),
  history: (
    <>
      <rect className="p" x="17" y="16" width="37" height="48" rx="5" />
      <rect className="a" x="27.5" y="11" width="16" height="9" rx="3" />
      <path className="sa" d="M24 30h23M24 37h23M24 44h14" />
      <circle className="b" cx="57" cy="56" r="11" />
      <path className="p" d={heart(57, 53.5)} />
    </>
  ),
  join: (
    <>
      <rect className="p" x="10" y="22" width="48" height="33" rx="5" />
      <circle className="c" cx="23.5" cy="34" r="5" />
      <path className="c" d="M15.5 48c0-5 3.5-7.5 8-7.5s8 2.5 8 7.5z" />
      <path className="sa" d="M37 33h14M37 40h10" />
      <circle className="a" cx="60" cy="55" r="11" />
      <path className="sp" d="M60 50v10M55 55h10" />
    </>
  ),
  // ---------- benefits (Utilization tiles) ----------
  bed: (
    <>
      <path d="M12 28v36M68 44v20" />
      <rect className="c" x="16" y="34" width="15" height="9" rx="4.5" />
      <circle className="p" cx="24" cy="31" r="5.5" />
      <path className="a" d="M30 44v-4a6 6 0 0 1 6-6h25a7 7 0 0 1 7 7v3z" />
      <rect className="p" x="12" y="44" width="56" height="10" rx="2" />
      <path d="M12 58h56" />
      <circle className="a" cx="60" cy="16" r="10" />
      <path className="sp" d="M60 11v10M55 16h10" />
    </>
  ),
  // a family of three (two parents and a child) with the hospital cross: the family's hospital cover
  'ipd-family': (
    <>
      <circle className="c" cx="49" cy="37.5" r="6.5" />
      <path className="c" d="M37 60c0-9.5 5.5-14.5 12-14.5S61 50.5 61 60z" />
      <circle className="p" cx="25" cy="36.5" r="7" />
      <path className="p" d="M12 60c0-10 6-15.5 13-15.5S38 50 38 60z" />
      <circle className="b" cx="37" cy="48.5" r="5" />
      <path className="a" d="M28.5 64c0-6.5 3.8-10 8.5-10s8.5 3.5 8.5 10z" />
      <path d="M8 64h58" />
      <circle className="a" cx="63" cy="22" r="9.5" />
      <path className="sp" d="M63 17.5v9M58.5 22h9" />
    </>
  ),
  // an older couple (her hair in a bun, his walking stick) with the hospital cross: cover for the member's parents
  'ipd-parents': (
    <>
      <circle className="b" cx="56.5" cy="34.5" r="3.6" />
      <circle className="c" cx="52" cy="39.5" r="6.5" />
      <path className="c" d="M40 62c0-9.5 5.5-14.5 12-14.5S64 52.5 64 62z" />
      <circle className="p" cx="28" cy="38.5" r="7" />
      <path className="sa" d="M21.5 37a6.8 6.8 0 0 1 13 0" />
      <path className="p" d="M15 62c0-10 6-15.5 13-15.5S41 52 41 62z" />
      <path d="M9 64V45c0-4 7-4 7 0" />
      <path d="M6 64h62" />
      <circle className="a" cx="65" cy="22" r="9.5" />
      <path className="sp" d="M65 17.5v9M60.5 22h9" />
    </>
  ),
  opd: (
    <>
      <path d="M18 12h8M42 12h8M22 12v14a12 12 0 0 0 24 0V12" />
      <path d="M34 38v8a12 12 0 0 0 24 0v-5" />
      <circle className="a" cx="58" cy="34" r="7.5" />
      <circle className="p" cx="58" cy="34" r="3" />
      <g transform="rotate(-35 22 60)">
        <rect className="p" x="11" y="55" width="22" height="10" rx="5" />
        <path className="b ns" d="M22 55h-6a5 5 0 0 0 0 10h6z" />
        <rect x="11" y="55" width="22" height="10" rx="5" />
        <path d="M22 55v10" />
      </g>
    </>
  ),
  critical: (
    <>
      <path className="c" d="M40 10l23 8v16c0 14-10 24-23 30-13-6-23-16-23-30V18z" />
      <path className="a" d="M40 54s-15-8.5-15-19a7.5 7.5 0 0 1 15-3.5 7.5 7.5 0 0 1 15 3.5c0 10.5-15 19-15 19z" />
      <path className="sp" d="M28 38h6l3-6 5 11 3-5h7" />
    </>
  ),
  maternity: (
    <>
      <path className="a" d="M34 36V16a20 20 0 0 1 20 20z" />
      <path className="p" d="M12 36h44a22 22 0 0 1-44 0z" />
      <path d="M56 36l4-11h7" />
      <path d="M24 56l-3 5M44 56l3 5" />
      <circle className="p" cx="20" cy="64" r="5" />
      <circle className="p" cx="48" cy="64" r="5" />
      <path className="b" d={heart(20, 14)} />
    </>
  ),
  dental: (
    <>
      <path className="p" d="M27 14c-9 0-13 8-12 16 1 8 5 11 6 19 1 7 3 15 8 15 5 0 5-13 11-13s6 13 11 13c5 0 7-8 8-15 1-8 5-11 6-19 1-8-3-16-12-16-6 0-8 3-13 3s-7-3-13-3z" />
      <path className="sa" d="M23 28c0-4 3-7 7-7" />
      <path className="b" d="M64 6l2.2 5.3 5.3 2.2-5.3 2.2L64 21l-2.2-5.3-5.3-2.2 5.3-2.2z" />
    </>
  ),
  optical: (
    <>
      <path d="M13 42L9 28M67 42l4-14" />
      <circle className="c" cx="24" cy="44" r="11.5" />
      <circle className="c" cx="56" cy="44" r="11.5" />
      <path d="M35.5 41c3-3 6-3 9 0" />
      <path className="sa" d="M18 40a7 7 0 0 1 5-4.5M50 40a7 7 0 0 1 5-4.5" />
      <path className="b" d="M40 10l2.2 5.3 5.3 2.2-5.3 2.2L40 25l-2.2-5.3-5.3-2.2 5.3-2.2z" />
    </>
  ),
  cover: (
    <>
      <path className="c" d="M20 24l30-11 5 11" />
      <rect className="p" x="12" y="24" width="52" height="38" rx="6" />
      <path className="c" d="M46 36h20v14H46a7 7 0 0 1 0-14z" />
      <circle className="a ns" cx="50" cy="43" r="2.6" />
    </>
  ),
  corporate: (
    <>
      <path d="M28 28v-5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5" />
      <rect className="p" x="13" y="28" width="46" height="32" rx="5" />
      <path d="M13 42h46" />
      <rect className="b" x="32" y="38" width="8" height="8" rx="2" />
      <circle className="a" cx="60" cy="56" r="10" />
      <path className="sp" d="M55.5 56l3 3 6-6" />
    </>
  ),
}

/* Every drawing is fitted into the same square in the middle of its circle (BOX units wide, centred on 40,40), so
   they all look the same size, sit in the centre, and never poke past the round backdrop: a BOX-wide square's
   corners are 31 units from the centre, inside the circle's 36. STROKE pads the measured shape for its outline. */
const BOX = 44
const STROKE = 1.5

/** One tile illustration, `size` px square; decorative (the tile's text names it). */
export function Art({ name, size = 76 }: { name: ArtName; size?: number }) {
  const fit = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    const g = fit.current
    if (!g || typeof g.getBBox !== 'function') return // no layout (tests): leave the drawing as drawn
    g.removeAttribute('transform')
    const b = g.getBBox()
    const w = b.width + STROKE * 2
    const h = b.height + STROKE * 2
    if (!w || !h) return
    const k = BOX / Math.max(w, h)
    const cx = b.x + b.width / 2
    const cy = b.y + b.height / 2
    g.setAttribute('transform', `translate(40 40) scale(${k.toFixed(4)}) translate(${(-cx).toFixed(2)} ${(-cy).toFixed(2)})`)
  }, [name])
  return (
    <svg className="art" viewBox="0 0 80 80" width={size} height={size} aria-hidden="true" focusable="false">
      <circle className="bg" cx="40" cy="40" r="36" />
      <g ref={fit}>
        <g className="g">{ART[name]}</g>
      </g>
    </svg>
  )
}

/** Three health cards fanned out, like cards in a wallet. */
export function CardsArt() {
  const card = (cls: string, x: number, y: number, rot: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rot} 110 68)`}>
      <rect className={cls} width="220" height="136" rx="16" />
      <circle className="a" cx="190" cy="30" r="12" />
      <circle className={`${cls} ns`} cx="195" cy="26" r="10" />
      <rect className="b" x="20" y="44" width="32" height="24" rx="5" />
      <path d="M20 56h32M36 44v24" />
      <path className="sa w3" d="M20 94h30M60 94h30M100 94h30" />
      <path d="M20 116h72" />
    </g>
  )
  return (
    <svg className="art ga-art" viewBox="0 0 420 240" aria-hidden="true" focusable="false">
      <g className="g">
        {card('b', 150, 18, 9)}
        {card('c', 118, 50, -3)}
        {card('p', 82, 84, -12)}
        <g transform="translate(296 176)">
          <rect className="p" width="112" height="44" rx="22" />
          <circle className="a" cx="22" cy="22" r="12" />
          <path className="sp" d="M16.5 22l4 4 7-7.5" />
          <path className="sa" d="M44 17h48M44 28h32" />
        </g>
      </g>
    </svg>
  )
}
