/*
  Who may open what, in the three-user flow:

    guest      not signed in: Home, panel hospitals, near me, emergency, BMI, help
    member     signed in with a free account (no company policy): also appointments, doctor online, discounts and
               health records
    corporate  signed in with a company (group) policy: everything, including the card, claims, utilization,
               salient features and family

  Visitors only browse on laptops (>= 1024px) for now; phones and tablets still open on the sign-in page.
*/
import { useMe } from '@/api/queries'
import { useSession } from '@/store/session'

export type Access = 'guest' | 'member' | 'corporate'

const RANK: Record<Access, number> = { guest: 0, member: 1, corporate: 2 }

/** Path prefixes and the level they need; anything not listed is open to everyone. */
const NEEDS: [prefix: string, need: Access][] = [
  ['/utilization', 'corporate'],
  ['/claims', 'corporate'],
  ['/card', 'corporate'],
  ['/salient', 'corporate'],
  ['/profile', 'corporate'],
  ['/letter', 'corporate'],
  ['/appointments', 'member'],
  ['/book', 'member'],
  ['/doctor', 'member'],
  ['/discounts', 'member'],
  ['/health', 'member'],
]

/** The level a page needs, from its path. */
export function needFor(pathname: string): Access {
  const hit = NEEDS.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  return hit ? hit[1] : 'guest'
}

export const allows = (have: Access, need: Access) => RANK[have] >= RANK[need]

/** Visitors may browse without signing in only on laptops. */
export const visitorsWelcome = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches

/**
 * The current user's level. A signed-in user is a corporate member when any of their policies belongs to a
 * company (a group policy). `pending` is true while their account is still loading.
 */
export function useAccess(): { access: Access; pending: boolean } {
  const signedIn = useSession((s) => !!s.token)
  const me = useMe()
  if (!signedIn) return { access: 'guest', pending: false }
  if (!me.data) return { access: 'member', pending: true }
  return { access: me.data.policies.some((p) => p.company !== null) ? 'corporate' : 'member', pending: false }
}
