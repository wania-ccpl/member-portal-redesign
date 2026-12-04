import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession } from '@/store/session'
import { ApiError } from '../errors'
import { doctorsAt, mockApi, resetMockData, utilizationOf } from './mock-api'
import * as seed from './seed'

vi.useFakeTimers({ toFake: ['setTimeout'] })
// Skip the fake latency; settle first so a rejection is never left unhandled while timers run.
const run = async <T>(p: Promise<T>): Promise<T> => {
  const settled = p.then((value) => ({ value }), (error: unknown) => ({ error }))
  await vi.runAllTimersAsync()
  const r = await settled
  if ('error' in r) throw r.error
  return r.value
}

describe('mock member API', () => {
  beforeEach(() => {
    resetMockData()
    useSession.getState().signOut()
  })

  it('signs in with the demo CNIC and password only', async () => {
    await expect(run(mockApi.signIn('35202-1234567-1', 'wrong'))).rejects.toMatchObject({ status: 401 })
    const { token } = await run(mockApi.signIn('3520212345671', seed.DEMO_PASSWORD))
    expect(token).toMatch(/^mock\./)
  })

  it('refuses member data without a session, and unknown ids with 404', async () => {
    await expect(run(mockApi.me())).rejects.toMatchObject({ status: 401 })
    useSession.getState().signIn('mock.t')
    const err = await run(mockApi.claim('CC-CLM-00-00000')).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).status).toBe(404)
  })

  it('works out utilization like the prototype', () => {
    const grp = seed.me.policies.find((p) => p.id === 'pol-grp')!
    const pools = Object.fromEntries(utilizationOf(grp, seed.claims).map((p) => [p.code, p]))
    // OPD: Rs 15,000 per person for 3 people; paid 5,240 (Ahmed) + 2,912 (Hamza)
    expect(pools.OPD).toMatchObject({ limit: 45000, used: 8152 })
    // parents: shared Rs 250,000; two approved pre-approvals
    expect(pools['HOSP-P']).toMatchObject({ limit: 250000, used: 205000 })
    // maternity lists the wife only
    expect(pools.MAT!.people.map((x) => x.relation)).toEqual(['spouse'])
  })

  it('lists the same doctors for the same hospital and specialty', () => {
    const h = seed.hospitals[0]!
    expect(doctorsAt(h, 'Cardiology')).toEqual(doctorsAt(h, 'Cardiology'))
    expect(doctorsAt(h, 'Cardiology')).toHaveLength(4)
  })
})
