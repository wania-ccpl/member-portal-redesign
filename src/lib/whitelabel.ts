/*
  White label. When the portal is served by the white-label server (`white labeling/whitelabel/server.py`), that
  server puts `window.WL` on the page before the app loads: the signed-in account, the partner whose brand the portal
  wears, and whether an admin is previewing a look. Without it (npm run dev, the prototype, a normal deploy) the portal
  is Crescent Care's, exactly as before.

  Colours are not set here: the server adds the partner's approved look as a style sheet (/wl/theme.css) that
  overrides the colour variables in src/styles. This file only carries names, the logo and the helpline.
*/
import { LOGO } from './assets'

export interface WhiteLabel {
  role: 'member'
  /** the account's username: keeps each account's demo data apart in this browser */
  user: string
  /** the member's full name */
  name: string
  /** the partner (insurer) whose brand the portal wears; replaces "Crescent Care" */
  partner: string
  /** the member's employer (the partner's client) */
  client: string
  /** the partner's logo, '' when none has been uploaded */
  logo: string
  /** the partner's helpline, '' when the partner has not set one */
  helpline: string
  /** an admin is looking at this account (Viewing as / Preview) */
  viewing: boolean
  /** while an admin previews the looks for this portal: the look shown and the others to switch to */
  preview: { portal: string; n: number; options: { n: number; name: string }[] } | null
}

declare global {
  interface Window {
    WL?: WhiteLabel
  }
}

/** The white-label account, or null when the portal runs on its own. */
export const WL: WhiteLabel | null = typeof window !== 'undefined' && window.WL?.role === 'member' ? window.WL : null

/** Crescent Care's 24/7 helpline (confirmed by Crescent Care 2026-12-03). */
const CC_HELPLINE = '021 111 112 275'
const CC_HELPLINE_TEL = '+9221111112275'

/** A dialable number from a written one: "021 111 112 275" -> "+9221111112275" (Pakistan numbers start with 0). */
export const telOf = (number: string): string => {
  const digits = number.replace(/[^\d+]/g, '')
  return digits.startsWith('0') && !digits.startsWith('00') ? `+92${digits.slice(1)}` : digits
}

/** Who the portal belongs to: Crescent Care, or the partner when white-labelled. */
export const BRAND = {
  /** short name, in sentences and titles ("Crescent Care helpline") */
  name: WL?.partner || 'Crescent Care',
  /** the name printed on the health card */
  legalName: WL?.partner || 'Crescent Care (Pvt) Ltd',
  logo: WL?.logo || LOGO,
  helpline: WL?.helpline || CC_HELPLINE,
  helplineTel: WL?.helpline ? telOf(WL.helpline) : CC_HELPLINE_TEL,
} as const

/** True when a policy's insurer is the white-label partner itself, so its logo is not shown twice beside the brand. */
export const sameAsBrand = (insurer: string | undefined): boolean => !!WL && insurer === WL.partner

/** Where the white-label server handles signing in, out and passwords (the portal's own pages are not used). */
export const WL_PAGES = { signOut: '/signout', password: '/password' } as const

/** Leave the app for one of the white-label server's own pages. */
export function goToServer(path: string): void {
  window.location.assign(path)
}
