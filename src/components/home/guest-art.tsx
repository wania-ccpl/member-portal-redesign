/*
  Small flat illustrations for the guest Home tiles (laptops): a soft round backdrop, white shapes with a deep sage
  outline, sage and sand accents. Plain inline SVG in the site palette (no images to download, no gradients); the
  colours come from CSS variables on .art, so dark mode only swaps the variables.
*/
import type { ReactNode } from 'react'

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

const heart = (x: number, y: number) =>
  `M${x} ${y + 5}s-5-3-5-6.5a2.6 2.6 0 0 1 5-1 2.6 2.6 0 0 1 5 1c0 3.5-5 6.5-5 6.5z`

const ART: Record<ArtName, ReactNode> = {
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
      <circle className="b" cx="57" cy="54" r="13" />
      <path d="M57 47v7l5 3" />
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

/** One tile illustration, `size` px square; decorative (the tile's text names it). */
export function Art({ name, size = 76 }: { name: ArtName; size?: number }) {
  return (
    <svg className="art" viewBox="0 0 80 80" width={size} height={size} aria-hidden="true" focusable="false">
      <circle className="bg" cx="40" cy="40" r="36" />
      <g className="g">{ART[name]}</g>
    </svg>
  )
}
