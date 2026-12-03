import type { Gender, Relation } from '@/api/types'

/**
 * An illustrated portrait for a person on the health card, picked from relation, gender and age: a man or woman, an
 * older man or woman (parents, 60+), a boy or girl (under 16). Drawn here as inline SVG, no image files or library.
 * The circle behind takes the surface colour of the theme; the people carry the colour.
 */
export type Variant = 'man' | 'woman' | 'elder-man' | 'elder-woman' | 'boy' | 'girl'

export function avatarVariant(relation: Relation, gender: Gender | null, age: number | null): Variant {
  if (relation === 'father') return 'elder-man'
  if (relation === 'mother') return 'elder-woman'
  const female = gender ? gender === 'F' : relation === 'daughter' || relation === 'spouse'
  if (age !== null && age < 16) return female ? 'girl' : 'boy'
  if (age !== null && age >= 60) return female ? 'elder-woman' : 'elder-man'
  return female ? 'woman' : 'man'
}

export const SKIN = '#c98c5f'
export const SKIN_SHADE = '#b07650'
export const HAIR = '#2b1d16'
export const GREY = '#a3a09b'

/** clothes per variant: muted, each a different hue so a family reads apart */
export const CLOTH: Record<Variant, string> = {
  man: '#3d5a80',
  woman: '#b0566c',
  'elder-man': '#6b7a55',
  'elder-woman': '#7b5d8f',
  boy: '#2f8a7e',
  girl: '#d48a3c',
}

export function FamilyAvatar({
  relation,
  gender,
  age,
  size = 44,
  className,
}: {
  relation: Relation
  gender: Gender | null
  age: number | null
  size?: number
  className?: string
}) {
  const v = avatarVariant(relation, gender, age)
  const child = v === 'boy' || v === 'girl'
  const elder = v === 'elder-man' || v === 'elder-woman'
  const cloth = CLOTH[v]
  // children: a slightly bigger head on a smaller body
  const head = child ? { cy: 29, rx: 11.5, ry: 12.5 } : { cy: 27, rx: 10.5, ry: 12 }
  const eyeY = head.cy + 1.5

  return (
    <svg className={`fam-avatar ${className ?? ''}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <clipPath id={`fa-clip-${v}`}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#fa-clip-${v})`}>
        <circle className="fam-avatar-bg" cx="32" cy="32" r="32" />

        {/* hair or dupatta behind the head */}
        {v === 'woman' && <path d="M19 30C18 17 25 12 32 12s14 5 13 18l2 18H17z" fill={HAIR} />}
        {v === 'elder-woman' && <path d="M16 50C15 31 19 13 32 12c13 1 17 19 16 38z" fill={cloth} />}
        {v === 'girl' && (
          <>
            <circle cx="18.5" cy="33" r="5" fill={HAIR} />
            <circle cx="45.5" cy="33" r="5" fill={HAIR} />
          </>
        )}

        {/* body */}
        <path d={child ? 'M15 66c0-11 7-16 17-16s17 5 17 16z' : 'M9 66c0-13 10-20 23-20s23 7 23 20z'} fill={cloth} />
        {v === 'woman' && <path d="M14 66c2-10 8-16 14-18l-4 18z" fill="#e6b56c" opacity=".85" />}
        {v === 'elder-man' && <path d="M32 47v10" stroke="#000" strokeOpacity=".18" strokeWidth="1.5" />}
        {v === 'man' && <path d="M27 46l5 6 5-6" fill="#f3f1ec" />}

        {/* neck and head */}
        <rect x="28" y={head.cy + 8} width="8" height="8" rx="3" fill={SKIN_SHADE} />
        <circle cx={32 - head.rx} cy={head.cy + 1} r="2.4" fill={SKIN_SHADE} />
        <circle cx={32 + head.rx} cy={head.cy + 1} r="2.4" fill={SKIN_SHADE} />
        <ellipse cx="32" cy={head.cy} rx={head.rx} ry={head.ry} fill={SKIN} />

        {/* hair on top */}
        {(v === 'man' || v === 'boy') && (
          <path
            d={v === 'boy' ? 'M20.5 28c-1-10 5-15 11.5-15s13 4 11.5 15c-2-6-6-8-11.5-8-4 0-7 1-9 3l-1-3c-1 2-1.5 5-1.5 8z' : 'M21.5 25c-.5-9 5-13 10.5-13s11 4 10.5 13c-2-5-6-7-10.5-7s-8.5 2-10.5 7z'}
            fill={HAIR}
          />
        )}
        {v === 'elder-man' && <path d="M21.5 25c0-8 5-12 10.5-12s10.5 4 10.5 12c-2-4-4-5-5-5-2 0-3 2-5.5 2s-3.5-2-5.5-2c-1 0-3 1-5 5z" fill={GREY} />}
        {v === 'woman' && <path d="M21.5 26c0-9 5-13 10.5-13s10.5 4 10.5 13c-3-5-6-7-10.5-7-1 2-6 5-10.5 7z" fill={HAIR} />}
        {v === 'girl' && (
          <>
            <path d="M20.5 28c-1-10 5-15 11.5-15s13 5 11.5 15c-3-6-7-8-11.5-8s-8.5 2-11.5 8z" fill={HAIR} />
            <circle cx="41" cy="17.5" r="2.6" fill="#e0525e" />
          </>
        )}
        {v === 'elder-woman' && (
          <>
            <path d="M22 24c1-6 5-8 10-8s9 2 10 8c-3-2-6-3-10-3s-7 1-10 3z" fill={GREY} />
            <path d="M19.5 26C20 16 25 11 32 11s12 5 12.5 15C41 18 37 15 32 15s-9 3-12.5 11z" fill={cloth} />
          </>
        )}

        {/* face */}
        <circle cx="28" cy={eyeY} r="1.3" fill={HAIR} />
        <circle cx="36" cy={eyeY} r="1.3" fill={HAIR} />
        <circle cx="25.5" cy={eyeY + 4} r="2" fill="#e07a6a" opacity=".28" />
        <circle cx="38.5" cy={eyeY + 4} r="2" fill="#e07a6a" opacity=".28" />
        {v === 'elder-man' && <path d={`M27.5 ${eyeY + 5}q4.5-2 9 0q-4.5 2.2-9 0z`} fill={GREY} />}
        <path
          d={`M29 ${eyeY + (v === 'elder-man' ? 7.5 : 5.5)}q3 2.4 6 0`}
          fill="none"
          stroke="#7a3f2e"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        {elder && (
          <g fill="none" stroke="#4a3b33" strokeWidth="1">
            <circle cx="28" cy={eyeY} r="3" />
            <circle cx="36" cy={eyeY} r="3" />
            <path d={`M31 ${eyeY}h2`} />
          </g>
        )}
      </g>
    </svg>
  )
}
