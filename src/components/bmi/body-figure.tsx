import type { ReactNode } from 'react'
import { CLOTH, GREY, HAIR, SKIN, SKIN_SHADE, type Variant } from '@/components/family-avatar'

/**
 * A full-body version of the family portraits for the BMI calculator, standing on y = 240 in a 100 x 240 box.
 * The caller sizes the svg to the height; `girth` widens the body (the head only a little) so a higher BMI reads as a
 * fuller figure, never a stretched one. `walking` swings the arms and legs in step (the calculator turns it on while
 * a value is changing and while a person walks in or out); it never loops by itself.
 */
export function BodyFigure({ variant, girth, walking = false, className }: { variant: Variant; girth: number; walking?: boolean; className?: string }) {
  const child = variant === 'boy' || variant === 'girl'
  return (
    <svg className={`bmi-figure${walking ? ' is-walking' : ''} ${className ?? ''}`} viewBox="0 0 100 240" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <ellipse cx="50" cy="236" rx={24 * girth} ry="3.5" className="bmi-shadow" />
      <g className="bmi-body" style={{ transform: `scaleX(${girth})` }}>
        {child ? <ChildBody v={variant} /> : <AdultBody v={variant} />}
      </g>
      <g className="bmi-head" style={{ transform: `scaleX(${Math.sqrt(girth)})` }}>
        {child ? <ChildHead v={variant} /> : <AdultHead v={variant} />}
      </g>
    </svg>
  )
}

const SHOE = '#1f1a17'

/** a limb that swings from `origin` (hip or shoulder) when walking; `back` swings the other way */
function Limb({ origin, back = false, children }: { origin: string; back?: boolean; children: ReactNode }) {
  return (
    <g className={`bmi-limb${back ? ' is-back' : ''}`} style={{ transformOrigin: origin }}>
      {children}
    </g>
  )
}

function Arms({ color, y = 52, len = 64 }: { color: string; y?: number; len?: number }) {
  return (
    <>
      <Limb origin={`31px ${y}px`} back>
        <path d={`M31 ${y}L21 ${y + len}`} stroke={color} strokeWidth="10" strokeLinecap="round" />
        <circle cx="20" cy={y + len + 5} r="5" fill={SKIN} />
      </Limb>
      <Limb origin={`69px ${y}px`}>
        <path d={`M69 ${y}L79 ${y + len}`} stroke={color} strokeWidth="10" strokeLinecap="round" />
        <circle cx="80" cy={y + len + 5} r="5" fill={SKIN} />
      </Limb>
    </>
  )
}

/** two legs from `hip` down to the shoes; `w` is the leg's half-width at the hip */
function Legs({ hip, color, inner = 2, outer = 17, foot = 10 }: { hip: number; color: string; inner?: number; outer?: number; foot?: number }) {
  const l = 50 - inner
  const r = 50 + inner
  return (
    <>
      <Limb origin={`${l - 8}px ${hip}px`}>
        <path d={`M${50 - outer} ${hip}L${l} ${hip}L${l - 3} 226L${l - 3 - foot} 226Z`} fill={color} />
        <ellipse cx={l - 8} cy="231" rx="9" ry="4.5" fill={SHOE} />
      </Limb>
      <Limb origin={`${r + 8}px ${hip}px`} back>
        <path d={`M${r} ${hip}L${50 + outer} ${hip}L${r + 3 + foot} 226L${r + 3} 226Z`} fill={color} />
        <ellipse cx={r + 8} cy="231" rx="9" ry="4.5" fill={SHOE} />
      </Limb>
    </>
  )
}

function AdultBody({ v }: { v: Variant }) {
  const c = CLOTH[v]
  if (v === 'woman' || v === 'elder-woman') {
    return (
      <>
        {v === 'woman' && <path d="M34 14Q34 4 50 4Q66 4 66 14L68 74L32 74Z" fill={HAIR} />}
        <Legs hip={150} color={v === 'woman' ? '#ece0cf' : '#e3dbe8'} inner={1} outer={13} foot={9} />
        <Arms color={c} />
        <path d="M30 46Q50 39 70 46L79 170Q50 177 21 170Z" fill={v === 'woman' ? c : '#b9a3c9'} />
        <path d="M29 47Q50 64 71 47L75 62Q50 80 25 62Z" fill={v === 'woman' ? '#e6b56c' : c} />
      </>
    )
  }
  if (v === 'elder-man') {
    return (
      <>
        <Legs hip={132} color="#ece6da" inner={1} outer={14} foot={10} />
        <Arms color={c} />
        <path d="M30 46Q50 39 70 46L75 150Q50 156 25 150Z" fill={c} />
        <path d="M50 47V96" stroke="#000" strokeOpacity=".18" strokeWidth="1.5" />
      </>
    )
  }
  // man
  return (
    <>
      <Legs hip={112} color="#2f3b52" />
      <Arms color={c} />
      <path d="M30 46Q50 39 70 46L73 116Q50 121 27 116Z" fill={c} />
      <path d="M44 46L50 55L56 46Z" fill="#f3f1ec" />
    </>
  )
}

function AdultHead({ v }: { v: Variant }) {
  const elder = v === 'elder-man' || v === 'elder-woman'
  return (
    <>
      <rect x="45" y="33" width="10" height="10" rx="3" fill={SKIN_SHADE} />
      {v === 'elder-woman' && <path d="M35 40C34 20 39 6 50 6S66 20 65 40Z" fill={CLOTH[v]} />}
      <ellipse cx="38.5" cy="23" rx="2.2" ry="3" fill={SKIN_SHADE} />
      <ellipse cx="61.5" cy="23" rx="2.2" ry="3" fill={SKIN_SHADE} />
      <ellipse cx="50" cy="22" rx="12" ry="14" fill={SKIN} />
      {v === 'man' && <path d="M38 19Q38 7 50 7Q62 7 62 19Q59 12 50 12Q41 12 38 19Z" fill={HAIR} />}
      {v === 'woman' && <path d="M38 21Q38 8 50 8Q62 8 62 21Q58 13 50 13Q46 17 38 21Z" fill={HAIR} />}
      {v === 'elder-man' && <path d="M38 18Q38 8 50 8Q62 8 62 18Q60 13 57 13Q53 15 50 15Q47 15 43 13Q40 13 38 18Z" fill={GREY} />}
      {v === 'elder-woman' && (
        <>
          <path d="M40 17Q41 11 50 11Q59 11 60 17Q56 15 50 15Q44 15 40 17Z" fill={GREY} />
          <path d="M37.5 22C38 11 43 8 50 8S62 11 62.5 22C60 14 56 12 50 12S40 14 37.5 22Z" fill={CLOTH[v]} />
        </>
      )}
      <Face y={23} moustache={v === 'elder-man'} glasses={elder} />
    </>
  )
}

function ChildBody({ v }: { v: Variant }) {
  const c = CLOTH[v]
  return (
    <>
      {v === 'girl' && (
        <>
          <circle cx="31" cy="34" r="6" fill={HAIR} />
          <circle cx="69" cy="34" r="6" fill={HAIR} />
        </>
      )}
      {v === 'girl' ? <Legs hip={150} color="#f2d7c9" inner={1} outer={11} foot={8} /> : <Legs hip={128} color="#3a4d6b" inner={1} outer={16} foot={10} />}
      <Arms color={c} y={64} len={56} />
      {v === 'girl' ? <path d="M33 58Q50 52 67 58L76 168Q50 174 24 168Z" fill={c} /> : <path d="M33 58Q50 52 67 58L69 132Q50 136 31 132Z" fill={c} />}
    </>
  )
}

function ChildHead({ v }: { v: Variant }) {
  return (
    <>
      <rect x="45" y="44" width="10" height="12" rx="3" fill={SKIN_SHADE} />
      <ellipse cx="35.5" cy="31" rx="2.4" ry="3.2" fill={SKIN_SHADE} />
      <ellipse cx="64.5" cy="31" rx="2.4" ry="3.2" fill={SKIN_SHADE} />
      <ellipse cx="50" cy="29" rx="15" ry="17" fill={SKIN} />
      {v === 'boy' ? (
        <path d="M35 27Q34 11 50 11Q66 11 65 27Q62 18 50 18Q44 18 40 21L39 17Q36 21 35 27Z" fill={HAIR} />
      ) : (
        <>
          <path d="M35 28Q34 11 50 11Q66 11 65 28Q61 18 50 18Q39 18 35 28Z" fill={HAIR} />
          <circle cx="62" cy="15" r="3" fill="#e0525e" />
        </>
      )}
      <Face y={31} />
    </>
  )
}

function Face({ y, moustache = false, glasses = false }: { y: number; moustache?: boolean; glasses?: boolean }) {
  return (
    <>
      <circle cx="45.5" cy={y} r="1.4" fill={HAIR} />
      <circle cx="54.5" cy={y} r="1.4" fill={HAIR} />
      <circle cx="42.5" cy={y + 4.5} r="2.2" fill="#e07a6a" opacity=".28" />
      <circle cx="57.5" cy={y + 4.5} r="2.2" fill="#e07a6a" opacity=".28" />
      {moustache && <path d={`M45.5 ${y + 5.5}q4.5-2.2 9 0q-4.5 2.4-9 0z`} fill={GREY} />}
      <path d={`M46.5 ${y + (moustache ? 8 : 6)}q3.5 2.6 7 0`} fill="none" stroke="#7a3f2e" strokeWidth="1.3" strokeLinecap="round" />
      {glasses && (
        <g fill="none" stroke="#4a3b33" strokeWidth="1">
          <circle cx="45.5" cy={y} r="3.2" />
          <circle cx="54.5" cy={y} r="3.2" />
          <path d={`M48.7 ${y}h2.6`} />
        </g>
      )}
    </>
  )
}
