import { afterEach, describe, expect, it, vi } from 'vitest'
import { canShareFiles, whatsappUrl } from './share-files'

const file = () => new File(['x'], 'a.pdf', { type: 'application/pdf' })

describe('share-files', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('cannot share files where the browser has no Web Share with files (desktop)', () => {
    vi.stubGlobal('navigator', {})
    expect(canShareFiles([file()])).toBe(false)
  })

  it('asks the browser when it can share', () => {
    vi.stubGlobal('navigator', { share: vi.fn(), canShare: vi.fn(() => true) })
    expect(canShareFiles([file()])).toBe(true)
    vi.stubGlobal('navigator', { share: vi.fn(), canShare: vi.fn(() => { throw new TypeError('nope') }) })
    expect(canShareFiles([file()])).toBe(false)
  })

  it('puts the whole message in the WhatsApp link', () => {
    expect(whatsappUrl('Open: https://x.test/shared/a?b=1&c')).toBe('https://wa.me/?text=Open%3A%20https%3A%2F%2Fx.test%2Fshared%2Fa%3Fb%3D1%26c')
  })
})
