import { describe, expect, it } from 'vitest'
import { demoPdf } from './demo-pdf'

describe('demoPdf', () => {
  it('makes a PDF whose xref offsets point at each object', async () => {
    const blob = demoPdf(['Lipid profile', 'Lab report - 2026-11-18', 'Brackets (and) back\\slash, Urdu اردو'])
    expect(blob.type).toBe('application/pdf')
    const text = await blob.text()
    expect(text.startsWith('%PDF-1.4')).toBe(true)
    const xrefAt = Number(/startxref\n(\d+)/.exec(text)![1])
    expect(text.slice(xrefAt, xrefAt + 4)).toBe('xref')
    const offsets = [...text.slice(xrefAt).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]))
    expect(offsets).toHaveLength(5)
    offsets.forEach((o, i) => expect(text.slice(o, o + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`))
    // the stream length matches its content
    const len = Number(/\/Length (\d+)/.exec(text)![1])
    const stream = /stream\n([\s\S]*?)\nendstream/.exec(text)![1]!
    expect(stream.length).toBe(len)
  })
})
