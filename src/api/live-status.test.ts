import { describe, expect, it } from 'vitest'
import { readEvents } from './live-status'

describe('readEvents', () => {
  it('reads complete events, skips pings, keeps the unfinished rest', () => {
    const { events, rest } = readEvents('data: {"type":"ready"}\n\n: ping\n\ndata: {"type":"claim","claimNo":"CLM-1"}\n\ndata: {"type":"cl')
    expect(events).toEqual([{ type: 'ready' }, { type: 'claim', claimNo: 'CLM-1' }])
    expect(rest).toBe('data: {"type":"cl')
  })

  it('joins an event split across two reads', () => {
    const first = readEvents('data: {"type":"claim",')
    expect(first.events).toEqual([])
    expect(readEvents(first.rest + '"claimNo":"CLM-2"}\n\n').events).toEqual([{ type: 'claim', claimNo: 'CLM-2' }])
  })

  it('ignores data that is not JSON', () => {
    expect(readEvents('data: hello\n\n').events).toEqual([])
  })
})
