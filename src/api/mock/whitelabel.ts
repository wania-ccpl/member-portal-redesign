/*
  White label (lib/whitelabel.ts): the demo data becomes the signed-in account's. The member's name, their family's
  surname, the employer and the insurer are taken from the white-label server, so every partner, client and member
  sees their own names. Figures stay the demo's. Runs once, before the mock API copies the seed.

  The insurer becomes the partner itself (the partner is the insurer whose brand the portal wears). Its logo is left
  out, because the partner's logo already heads every page; the insurer's name shows wherever a logo would.
*/
import { WL } from '@/lib/whitelabel'
import * as seed from './seed'

const DEMO_NAME = 'Ahmed Raza'
const DEMO_EMPLOYER = 'Northwind Textiles (Pvt) Ltd'
const DEMO_INSURER = 'Crescent Takaful'

let done = false

/** Applies `change` to every text value under `node` (objects and arrays, each visited once). */
function eachText(node: unknown, change: (key: string, value: string) => string, seen = new Set<object>()): void {
  if (!node || typeof node !== 'object' || seen.has(node)) return
  seen.add(node)
  const record = node as Record<string, unknown>
  for (const key of Object.keys(record)) {
    const value = record[key]
    if (typeof value === 'string') record[key] = change(key, value)
    else eachText(value, change, seen)
  }
}

export function personaliseSeed(): void {
  if (!WL || done) return
  done = true
  const name = WL.name || DEMO_NAME
  const first = name.split(' ')[0] ?? name
  const email = `${name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@example.com`
  const employer = WL.client || DEMO_EMPLOYER
  const insurer = WL.partner || DEMO_INSURER

  eachText([seed.me, seed.claims, seed.notifications, seed.appointments, seed.labReports, seed.salient], (key, value) => {
    if (key === 'id' || key.endsWith('Id')) return value
    if (key === 'email' && value === 'ahmed.raza@example.com') return email
    if (key === 'insurerLogoUrl') return value
    // "Ayesha Ahmed", "Hamza Ahmed": the children and spouse carry the member's first name (never "Dr Bilal Ahmed")
    const family = /^([A-Z][a-z]+) Ahmed$/.exec(value)
    if (family && key === 'name') return `${family[1]} ${first}`
    return value.split(DEMO_NAME).join(name).split(DEMO_EMPLOYER).join(employer).split(DEMO_INSURER).join(insurer)
  })

  // the insurer's logo: the partner's own logo already heads the page, so its name stands in (see above)
  const policies = [...seed.me.policies, ...Object.values(seed.salient)]
  for (const p of policies) if (p.insurer === insurer) p.insurerLogoUrl = null
}
