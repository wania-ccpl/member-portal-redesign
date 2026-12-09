import { afterEach, describe, expect, it, vi } from 'vitest'
import type { WhiteLabel } from './whitelabel'

const account: WhiteLabel = {
  role: 'member',
  user: 'p01-c1-member1',
  name: 'Hira Qureshi',
  partner: 'Alpha Mutual',
  client: 'Nimbus Textiles Ltd',
  logo: '/assets/brand/logo.png',
  helpline: '042 111 222 333',
  viewing: false,
  preview: null,
}

/** Modules read window.WL once, when they load: load them fresh with the account on the page. */
async function loadWith(wl: WhiteLabel | undefined) {
  vi.resetModules()
  window.WL = wl
  return {
    lib: await import('./whitelabel'),
    seed: await import('@/api/mock/seed'),
    personalise: (await import('@/api/mock/whitelabel')).personaliseSeed,
  }
}

afterEach(() => {
  delete window.WL
  vi.resetModules()
})

describe('white label', () => {
  it('is Crescent Care when the white-label server is not there', async () => {
    const { lib } = await loadWith(undefined)
    expect(lib.WL).toBeNull()
    expect(lib.BRAND.name).toBe('Crescent Care')
    expect(lib.BRAND.helplineTel).toBe('+9221111112275')
    expect(lib.sameAsBrand('Crescent Takaful')).toBe(false)
  })

  it('takes the partner name, logo and helpline from the account', async () => {
    const { lib } = await loadWith(account)
    expect(lib.BRAND).toMatchObject({ name: 'Alpha Mutual', legalName: 'Alpha Mutual', logo: '/assets/brand/logo.png', helpline: '042 111 222 333' })
    expect(lib.BRAND.helplineTel).toBe('+9242111222333')
    expect(lib.sameAsBrand('Alpha Mutual')).toBe(true)
  })

  it('keeps Crescent Care’s logo and helpline when the partner has none', async () => {
    const { lib } = await loadWith({ ...account, logo: '', helpline: '' })
    expect(lib.BRAND.logo).toMatch(/ccpl-mark\.png$/)
    expect(lib.BRAND.helpline).toBe('021 111 112 275')
  })

  it('dials written numbers', async () => {
    const { lib } = await loadWith(undefined)
    expect(lib.telOf('021 111 112 275')).toBe('+9221111112275')
    expect(lib.telOf('+44 20 7946 0000')).toBe('+442079460000')
    expect(lib.telOf('0092 21 111')).toBe('009221111')
  })

  it('gives the demo data the account’s names, the employer and the partner as insurer', async () => {
    const { seed, personalise } = await loadWith(account)
    personalise()
    personalise() // only once
    expect(seed.me.name).toBe('Hira Qureshi')
    expect(seed.me.company).toBe('Nimbus Textiles Ltd')
    expect(seed.me.email).toBe('hira.qureshi@example.com')
    expect(seed.me.people.map((p) => p.name)).toContain('Hamza Hira')
    expect(seed.me.id).toBe('m-ahmed-raza') // ids stay as they are
    for (const p of seed.me.policies) {
      expect(p.insurer).toBe('Alpha Mutual')
      expect(p.insurerLogoUrl).toBeNull()
    }
    expect(JSON.stringify([seed.me, seed.claims, seed.notifications])).not.toMatch(/Ahmed Raza|Northwind|Crescent Takaful/)
    expect(JSON.stringify(seed.appointments)).toContain('Dr Bilal Ahmed') // a doctor, not the member's family
  })
})
