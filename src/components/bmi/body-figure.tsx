import { type ReactNode, useId } from 'react'
import { GREY, HAIR, SKIN, SKIN_SHADE, type Variant } from '@/components/family-avatar'

/**
 * A full-body person for the BMI calculator, after the user's reference: a friendly character with a big head, arms
 * crossed, a T-shirt, trousers and sneakers, softly shaded so it reads rounded. Standing on y = 240 in a 100 x 240 box;
 * the caller sizes the svg to the height.
 *
 * `girth` (about 0.8 to 1.55, from the BMI) is drawn into the shape, not stretched onto it: the tummy, hips, arms,
 * legs and cheeks fill out as it rises and slim down as it falls, while the shoulders and head change only a little.
 * `walking` swings the legs and bobs the body (while a value is changing, and when a person walks in or out).
 */
export function BodyFigure({ variant, girth, walking = false, className }: { variant: Variant; girth: number; walking?: boolean; className?: string }) {
  const id = useId().replace(/:/g, '')
  const look = LOOK[variant]
  const g = Math.min(1.6, Math.max(0.75, girth))
  const kid = variant === 'boy' || variant === 'girl'
  const b = build(kid, look.female, g)
  const sh = (name: string) => `url(#${id}-${name})`
  return (
    <svg className={`bmi-figure${walking ? ' is-walking' : ''} ${className ?? ''}`} viewBox="0 0 100 240" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        {/* each colour lit from the left: lighter on the left edge, darker on the right, like a soft 3D render */}
        {(['top', 'top2', 'bottom', 'skin', 'shoe', 'hair', 'extra'] as const).map((k) => (
          <linearGradient key={k} id={`${id}-${k}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${look[k]} 78%, #fff)` }} />
            <stop offset=".45" style={{ stopColor: look[k] }} />
            <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${look[k]} 72%, #000)` }} />
          </linearGradient>
        ))}
      </defs>
      <ellipse cx="50" cy="236.5" rx={15 + 9 * g} ry="3.2" className="bmi-shadow" />
      <g className="bmi-body">
        {look.backHair && <path d={look.backHair(b)} fill={sh('hair')} />}
        <Legs b={b} pants={sh('bottom')} shoe={sh('shoe')} sole={look.sole} skirt={look.tunic ? sh('top') : null} />
        <Torso b={b} fill={sh('top')} tunic={look.tunic} />
        {look.cardigan && <Cardigan b={b} fill={sh('top2')} />}
        <Arms b={b} sleeve={look.longSleeve ? sh(look.cardigan ? 'top2' : 'top') : sh('top')} long={look.longSleeve} skin={sh('skin')} />
        {look.dupatta && <path d={`M${50 - b.sh - 3} ${b.neck + 4}Q50 ${b.neck + 20} ${50 + b.sh + 3} ${b.neck + 4}L${50 + b.sh + 5} ${b.neck + 14}Q50 ${b.neck + 32} ${50 - b.sh - 5} ${b.neck + 14}Z`} fill={sh('extra')} />}
      </g>
      <g className="bmi-head">
        <Head b={b} v={variant} skin={sh('skin')} hair={sh('hair')} extra={sh('extra')} />
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------------------------------------------------ */

interface Look {
  female: boolean
  top: string
  /** a second top colour (cardigan) */
  top2: string
  bottom: string
  shoe: string
  sole: string
  skin: string
  hair: string
  /** headscarf, hair clip */
  extra: string
  longSleeve?: boolean
  cardigan?: boolean
  /** a long kameez over the trousers */
  tunic?: boolean
  dupatta?: boolean
  backHair?: (b: Build) => string
}

const LOOK: Record<Variant, Look> = {
  // the reference's man: white T-shirt, navy trousers, yellow sneakers, a beard
  man: { female: false, top: '#f3f3f1', top2: '#f3f3f1', bottom: '#1f2a4d', shoe: '#f0be2e', sole: '#ffffff', skin: SKIN, hair: HAIR, extra: HAIR },
  // the reference's woman: light grey T-shirt, purple trousers, a bun, grey sneakers
  woman: {
    female: true, top: '#e4e5e9', top2: '#e4e5e9', bottom: '#6a2fd1', shoe: '#c9ccd3', sole: '#ffffff', skin: SKIN, hair: HAIR, extra: HAIR,
    backHair: (b) => `M${50 - 11} ${b.headY + 2}Q${50 - 14} ${b.headY + 16} ${50 - 9} ${b.headY + 17}L${50 + 9} ${b.headY + 17}Q${50 + 14} ${b.headY + 16} ${50 + 11} ${b.headY + 2}Z`,
  },
  'elder-man': { female: false, top: '#f1efe9', top2: '#6b7a55', bottom: '#cdbf9f', shoe: '#5a3d2b', sole: '#3a281d', skin: SKIN, hair: GREY, extra: GREY, longSleeve: true, cardigan: true },
  'elder-woman': { female: true, top: '#7b5d8f', top2: '#7b5d8f', bottom: '#e8e1d6', shoe: '#5a3d2b', sole: '#3a281d', skin: SKIN, hair: GREY, extra: '#9a7fb0', longSleeve: true, tunic: true, dupatta: true },
  boy: { female: false, top: '#2f8a7e', top2: '#2f8a7e', bottom: '#2b3d63', shoe: '#e9553f', sole: '#ffffff', skin: SKIN, hair: HAIR, extra: HAIR },
  girl: {
    female: true, top: '#f0a345', top2: '#f0a345', bottom: '#f2d7c9', shoe: '#e9553f', sole: '#ffffff', skin: SKIN, hair: HAIR, extra: '#e0525e', tunic: true,
  },
}

/** Every measurement of the figure for one body shape (adult or child, man or woman, girth). */
interface Build {
  g: number
  kid: boolean
  female: boolean
  headY: number // head centre
  headR: number
  cheek: number // extra face width from girth
  neck: number // where the neck meets the shoulders
  sh: number // shoulder half-width
  chest: number // half-width at the chest
  belly: number // half-width at the belly
  bellyY: number
  hip: number // half-width at the hips
  hipY: number // where the top ends and the legs begin
  leg: number // one leg's width at the top
  arm: number // arm thickness
  armY: number // where the crossed forearms sit
}

function build(kid: boolean, female: boolean, g: number): Build {
  const up = Math.max(0, g - 1) // only grows above a healthy shape
  const down = Math.min(0, g - 1) // only shrinks below it
  if (kid) {
    return {
      g, kid, female,
      headY: 34, headR: 17, cheek: up * 5 + down * 1.5,
      neck: 54,
      sh: 15 + up * 2 + down * 2,
      chest: 15 + up * 8 + down * 4,
      belly: 15 + up * 16 + down * 6,
      bellyY: 104,
      hip: 15 + up * 11 + down * 5,
      hipY: 140,
      leg: 11 + up * 8 + down * 4,
      arm: 8 + up * 5 + down * 2.5,
      armY: 90,
    }
  }
  return {
    g, kid, female,
    headY: 24, headR: 14, cheek: up * 4.5 + down * 1.5,
    neck: 44,
    sh: (female ? 15.5 : 17.5) + up * 3.5 + down * 2.5,
    chest: (female ? 15 : 17) + up * 9 + down * 5,
    belly: (female ? 14 : 15.5) + up * 20 + down * 7,
    bellyY: 104,
    hip: (female ? 17 : 15.5) + up * 14 + down * 6,
    hipY: female ? 124 : 122,
    leg: (female ? 12 : 12.5) + up * 10 + down * 5,
    arm: 8.5 + up * 6 + down * 3,
    armY: 78,
  }
}

/* ------------------------------------------------------------------------------------------------------------ */

/** a leg that swings from the hip when walking; `back` swings the other way */
function Limb({ origin, back = false, children }: { origin: string; back?: boolean; children: ReactNode }) {
  return (
    <g className={`bmi-limb${back ? ' is-back' : ''}`} style={{ transformOrigin: origin }}>
      {children}
    </g>
  )
}

function Legs({ b, pants, shoe, sole, skirt }: { b: Build; pants: string; shoe: string; sole: string; skirt: string | null }) {
  const top = b.hipY - 4
  const ankle = 224
  const gap = 1.4
  const one = (side: -1 | 1) => {
    const inner = 50 + side * gap
    const outer = 50 + side * (gap + b.leg)
    const footX = 50 + side * (gap + b.leg * 0.5)
    const ankleHalf = 4.6 + (b.g - 1) * 1.2
    return (
      <Limb key={side} origin={`${footX}px ${top}px`} back={side === 1}>
        <path
          d={`M${inner} ${top}L${outer} ${top}Q${outer + side * 1.5} ${(top + ankle) / 2} ${footX + side * ankleHalf} ${ankle}L${footX - side * ankleHalf} ${ankle}Q${inner} ${(top + ankle) / 2 + 20} ${inner} ${top}Z`}
          fill={pants}
        />
        {/* sneaker: a rounded upper on a white sole, toes out */}
        <path d={`M${footX - 6} 228Q${footX - 6} 222 ${footX} 222Q${footX + side * 6} 222 ${footX + side * 9} 229L${footX + side * 9} 232L${footX - side * 7} 232Z`} fill={shoe} />
        <rect x={Math.min(footX - side * 7, footX + side * 9.5)} y="231.5" width="16.5" height="3.6" rx="1.8" fill={sole} />
      </Limb>
    )
  }
  return (
    <>
      {one(-1)}
      {one(1)}
      {/* the seat joins the two legs */}
      <path d={`M${50 - b.hip + 1} ${top - 2}L${50 + b.hip - 1} ${top - 2}L${50 + gap + b.leg} ${top + 14}L${50 - gap - b.leg} ${top + 14}Z`} fill={pants} />
      {skirt && (
        // girl's dress / kameez hem flares over the legs
        <path d={`M${50 - b.hip} ${top - 4}L${50 + b.hip} ${top - 4}L${50 + b.hip + 5} ${b.kid ? 168 : 172}Q50 ${b.kid ? 174 : 178} ${50 - b.hip - 5} ${b.kid ? 168 : 172}Z`} fill={skirt} />
      )}
    </>
  )
}

/** shoulders to hem: rounded shoulders, then chest, belly (the part that changes most) and hips */
function Torso({ b, fill, tunic = false }: { b: Build; fill: string; tunic?: boolean }) {
  const t = b.neck + 2
  const hem = b.hipY + (tunic ? 0 : 4)
  const d = [
    `M${50 - b.sh} ${t + 8}`,
    `Q${50 - b.sh} ${t} ${50 - b.sh + 8} ${t - 1}`,
    `L${50 + b.sh - 8} ${t - 1}`,
    `Q${50 + b.sh} ${t} ${50 + b.sh} ${t + 8}`,
    `C${50 + b.chest} ${t + 22} ${50 + b.belly} ${b.bellyY - 14} ${50 + b.belly} ${b.bellyY}`,
    `C${50 + b.belly} ${b.bellyY + 12} ${50 + b.hip} ${hem - 8} ${50 + b.hip} ${hem}`,
    `Q50 ${hem + 4} ${50 - b.hip} ${hem}`,
    `C${50 - b.hip} ${hem - 8} ${50 - b.belly} ${b.bellyY + 12} ${50 - b.belly} ${b.bellyY}`,
    `C${50 - b.belly} ${b.bellyY - 14} ${50 - b.chest} ${t + 22} ${50 - b.sh} ${t + 8}Z`,
  ].join('')
  return (
    <>
      <path d={d} fill={fill} />
      {/* the neckline */}
      <path d={`M${50 - 6} ${t - 1}Q50 ${t + 7} ${50 + 6} ${t - 1}`} fill="none" stroke="#000" strokeOpacity=".12" strokeWidth="1.6" strokeLinecap="round" />
    </>
  )
}

/** an open cardigan over the shirt: two fronts with a gap down the middle */
function Cardigan({ b, fill }: { b: Build; fill: string }) {
  const t = b.neck + 1
  const hem = b.hipY + 6
  const side = (s: -1 | 1) =>
    `M${50 + s * 5} ${t}L${50 + s * (b.sh - 7)} ${t - 1}Q${50 + s * b.sh} ${t} ${50 + s * b.sh} ${t + 8}C${50 + s * b.chest} ${t + 22} ${50 + s * (b.belly + 0.6)} ${b.bellyY - 14} ${50 + s * (b.belly + 0.6)} ${b.bellyY}C${50 + s * (b.belly + 0.6)} ${b.bellyY + 12} ${50 + s * (b.hip + 0.6)} ${hem - 8} ${50 + s * (b.hip + 0.6)} ${hem}L${50 + s * 7} ${hem}Z`
  return (
    <>
      <path d={side(-1)} fill={fill} />
      <path d={side(1)} fill={fill} />
    </>
  )
}

/**
 * Arms crossed over the chest, as in the reference: the upper arms down the sides (in the sleeves), the forearms
 * across the front, one over the other, hands tucked in.
 */
function Arms({ b, sleeve, long = false, skin }: { b: Build; sleeve: string; long?: boolean; skin: string }) {
  const t = b.neck + 6
  const elbowY = b.armY + 6
  const out = Math.max(b.chest, b.belly * 0.92) + b.arm * 0.55
  const L = { sx: 50 - b.sh + 2, ex: 50 - out }
  const R = { sx: 50 + b.sh - 2, ex: 50 + out }
  const fore = long ? sleeve : skin
  const upper = (s: { sx: number; ex: number }, dir: -1 | 1) => (
    <>
      <path d={`M${s.sx} ${t}Q${s.ex + dir * 1.5} ${(t + elbowY) / 2} ${s.ex} ${elbowY}`} stroke={long ? sleeve : skin} strokeWidth={b.arm} strokeLinecap="round" fill="none" />
      {!long && <path d={`M${s.sx} ${t}Q${s.sx + dir * 3} ${t + 9} ${s.sx + dir * 3.5} ${t + 15}`} stroke={sleeve} strokeWidth={b.arm + 3} strokeLinecap="round" fill="none" />}
    </>
  )
  return (
    <>
      {upper(R, 1)}
      {/* the right forearm, behind: from the right elbow across to under the left upper arm */}
      <path d={`M${R.ex} ${elbowY}Q50 ${b.armY + 3} ${L.ex + b.arm * 0.6} ${b.armY - 3}`} stroke={fore} strokeWidth={b.arm * 0.95} strokeLinecap="round" fill="none" />
      {upper(L, -1)}
      {/* the left forearm, in front: from the left elbow across, the hand resting on the right upper arm */}
      <path d={`M${L.ex} ${elbowY}Q50 ${b.armY + 6} ${R.ex - b.arm * 0.3} ${b.armY - 2}`} stroke={fore} strokeWidth={b.arm} strokeLinecap="round" fill="none" />
      <ellipse cx={R.ex - b.arm * 0.2} cy={b.armY - 3} rx={b.arm * 0.55} ry={b.arm * 0.62} fill={skin} />
      {/* a crease where the arms cross */}
      <path d={`M${50 - b.arm * 0.4} ${b.armY + 1}q${b.arm * 0.4} ${b.arm * 0.7} ${b.arm * 0.9} 0`} fill="none" stroke="#000" strokeOpacity=".14" strokeWidth="1" />
    </>
  )
}

function Head({ b, v, skin, hair, extra }: { b: Build; v: Variant; skin: string; hair: string; extra: string }) {
  const y = b.headY
  const r = b.headR
  const rx = r * 0.92 + b.cheek
  const elder = v === 'elder-man' || v === 'elder-woman'
  const eyeY = y + r * 0.08
  const eyeDX = r * 0.36
  return (
    <>
      {/* neck */}
      <rect x={50 - 4.5 - b.cheek * 0.3} y={y + r - 4} width={9 + b.cheek * 0.6} height={b.neck - (y + r) + 7} rx="3" fill={SKIN_SHADE} />
      {/* ears */}
      <ellipse cx={50 - rx + 0.6} cy={y + 2} rx="2.6" ry="3.6" fill={SKIN_SHADE} />
      <ellipse cx={50 + rx - 0.6} cy={y + 2} rx="2.6" ry="3.6" fill={SKIN_SHADE} />
      {/* face: rounder and fuller-cheeked with girth */}
      <path
        d={`M${50 - rx} ${y - r * 0.15}C${50 - rx} ${y - r * 1.05} ${50 + rx} ${y - r * 1.05} ${50 + rx} ${y - r * 0.15}C${50 + rx} ${y + r * 0.75} ${50 + rx * 0.55} ${y + r} 50 ${y + r}C${50 - rx * 0.55} ${y + r} ${50 - rx} ${y + r * 0.75} ${50 - rx} ${y - r * 0.15}Z`}
        fill={skin}
      />
      {b.g > 1.3 && <path d={`M${50 - rx * 0.45} ${y + r * 0.92}Q50 ${y + r * 1.12} ${50 + rx * 0.45} ${y + r * 0.92}`} fill="none" stroke={SKIN_SHADE} strokeWidth="1.2" strokeLinecap="round" />}

      {/* hair, per person */}
      {v === 'man' && (
        <>
          <path d={`M${50 - rx - 0.5} ${y - 1}C${50 - rx - 1} ${y - r * 1.25} ${50 + rx + 2} ${y - r * 1.35} ${50 + rx + 0.5} ${y - 1}C${50 + rx - 2} ${y - r * 0.6} ${50 - 2} ${y - r * 0.85} ${50 - rx + 3} ${y - r * 0.4}Z`} fill={hair} />
          {/* a short, neat beard along the jaw that leaves the mouth clear, and a thin moustache */}
          <path d={`M${50 - rx + 0.4} ${y - 1}C${50 - rx + 0.8} ${y + r * 1.34} ${50 + rx - 0.8} ${y + r * 1.34} ${50 + rx - 0.4} ${y - 1}L${50 + rx - 2.4} ${y + r * 0.1}C${50 + rx * 0.6} ${y + r * 0.98} ${50 - rx * 0.6} ${y + r * 0.98} ${50 - rx + 2.4} ${y + r * 0.1}Z`} fill={hair} opacity=".88" />
          <path d={`M${50 - 4.2} ${y + r * 0.46}Q50 ${y + r * 0.3} ${50 + 4.2} ${y + r * 0.46}Q50 ${y + r * 0.42} ${50 - 4.2} ${y + r * 0.46}Z`} fill={hair} opacity=".88" />
        </>
      )}
      {v === 'woman' && (
        <>
          <circle cx="50" cy={y - r - 3} r="6.5" fill={hair} />
          <path d={`M${50 - rx - 0.6} ${y + 2}C${50 - rx - 1} ${y - r * 1.2} ${50 + rx + 1} ${y - r * 1.2} ${50 + rx + 0.6} ${y + 2}C${50 + rx - 1.5} ${y - r * 0.55} ${50 + 1} ${y - r * 0.6} ${50 - 1} ${y - r * 0.75}C${50 - 4} ${y - r * 0.5} ${50 - rx + 1} ${y - r * 0.55} ${50 - rx - 0.6} ${y + 2}Z`} fill={hair} />
        </>
      )}
      {v === 'elder-man' && (
        <>
          <path d={`M${50 - rx - 0.3} ${y}C${50 - rx - 0.5} ${y - r * 1.1} ${50 + rx + 0.5} ${y - r * 1.1} ${50 + rx + 0.3} ${y}C${50 + rx - 2} ${y - r * 0.55} ${50 + 5} ${y - r * 0.7} 50 ${y - r * 0.62}C${50 - 5} ${y - r * 0.7} ${50 - rx + 2} ${y - r * 0.55} ${50 - rx - 0.3} ${y}Z`} fill={hair} />
          <path d={`M${50 - rx + 1} ${y + 3}C${50 - rx + 2} ${y + r * 1.0} ${50 + rx - 2} ${y + r * 1.0} ${50 + rx - 1} ${y + 3}C${50 + rx * 0.5} ${y + r * 0.6} ${50 - rx * 0.5} ${y + r * 0.6} ${50 - rx + 1} ${y + 3}Z`} fill={hair} opacity=".9" />
        </>
      )}
      {v === 'elder-woman' && (
        // headscarf over the head, framing the face
        <path d={`M${50 - rx - 3} ${y + r * 0.9}C${50 - rx - 5} ${y - r * 1.35} ${50 + rx + 5} ${y - r * 1.35} ${50 + rx + 3} ${y + r * 0.9}L${50 + rx - 0.5} ${y + r * 0.2}C${50 + rx - 1} ${y - r * 0.85} ${50 - rx + 1} ${y - r * 0.85} ${50 - rx + 0.5} ${y + r * 0.2}Z`} fill={extra} />
      )}
      {v === 'boy' && (
        <path d={`M${50 - rx - 0.5} ${y}C${50 - rx - 1} ${y - r * 1.2} ${50 + rx + 1} ${y - r * 1.2} ${50 + rx + 0.5} ${y}C${50 + rx - 3} ${y - r * 0.5} ${50 - 3} ${y - r * 0.75} ${50 - rx + 4} ${y - r * 0.3}Z`} fill={hair} />
      )}
      {v === 'girl' && (
        <>
          <circle cx={50 - rx - 2} cy={y + 2} r="5.5" fill={hair} />
          <circle cx={50 + rx + 2} cy={y + 2} r="5.5" fill={hair} />
          <path d={`M${50 - rx - 0.6} ${y + 1}C${50 - rx - 1} ${y - r * 1.2} ${50 + rx + 1} ${y - r * 1.2} ${50 + rx + 0.6} ${y + 1}C${50 + rx - 2} ${y - r * 0.5} ${50 - rx + 2} ${y - r * 0.5} ${50 - rx - 0.6} ${y + 1}Z`} fill={hair} />
          <circle cx={50 + rx * 0.62} cy={y - r * 0.72} r="2.6" fill={extra} />
        </>
      )}

      {/* eyes with a catch-light, brows, cheeks, smile */}
      <ellipse cx={50 - eyeDX} cy={eyeY} rx="1.6" ry="2" fill="#1c1512" />
      <ellipse cx={50 + eyeDX} cy={eyeY} rx="1.6" ry="2" fill="#1c1512" />
      <circle cx={50 - eyeDX + 0.5} cy={eyeY - 0.7} r=".55" fill="#fff" />
      <circle cx={50 + eyeDX + 0.5} cy={eyeY - 0.7} r=".55" fill="#fff" />
      <path d={`M${50 - eyeDX - 2.4} ${eyeY - 4}q2.4 -1.6 4.8 0M${50 + eyeDX - 2.4} ${eyeY - 4}q2.4 -1.6 4.8 0`} fill="none" stroke={v === 'elder-man' || v === 'elder-woman' ? GREY : HAIR} strokeWidth="1.2" strokeLinecap="round" />
      <circle cx={50 - eyeDX - 1.5} cy={eyeY + 4.6} r={2.3 + b.cheek * 0.25} fill="#e07a6a" opacity=".25" />
      <circle cx={50 + eyeDX + 1.5} cy={eyeY + 4.6} r={2.3 + b.cheek * 0.25} fill="#e07a6a" opacity=".25" />
      {v === 'man' ? (
        <path d={`M${50 - 2.8} ${y + r * 0.6}q2.8 2.2 5.6 0`} fill="none" stroke="#5a2a1e" strokeWidth="1.2" strokeLinecap="round" />
      ) : (
        <path d={`M${50 - 3.2} ${y + r * 0.5}q3.2 2.6 6.4 0`} fill="none" stroke="#7a3f2e" strokeWidth="1.2" strokeLinecap="round" />
      )}
      {elder && (
        <g fill="none" stroke="#4a3b33" strokeWidth=".9">
          <circle cx={50 - eyeDX} cy={eyeY} r="3.3" />
          <circle cx={50 + eyeDX} cy={eyeY} r="3.3" />
          <path d={`M${50 - eyeDX + 3.3} ${eyeY}h${2 * eyeDX - 6.6}`} />
        </g>
      )}
    </>
  )
}
