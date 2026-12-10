import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSession } from '@/store/session'
import { ApiError } from '../errors'
import { doctorsAt, healthRecordsOf, mockApi, resetMockData, utilizationOf } from './mock-api'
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

  it('signs up a free account, signs it in, and refuses a CNIC that already has one', async () => {
    const input = { name: 'Sana Malik', cnic: '42101-9876543-2', dob: '1995-04-20', phone: '0321-1234567', email: '', password: 'Health2026' }
    const { token } = await run(mockApi.signUp(input))
    expect(token).toMatch(/^mock\.free\./)
    useSession.getState().signIn(token)
    const me = await run(mockApi.me())
    expect(me).toMatchObject({ name: 'Sana Malik', gender: 'F', company: null, policies: [], cnicMasked: '42101-•••••••-2', phoneMasked: '0321 •••• 567' })
    useSession.getState().signOut()
    await expect(run(mockApi.signIn('4210198765432', 'Health2026'))).resolves.toHaveProperty('token')
    await expect(run(mockApi.signUp(input))).rejects.toMatchObject({ status: 409 })
    await expect(run(mockApi.signUp({ ...input, cnic: seed.DEMO_CNIC }))).rejects.toMatchObject({ status: 409 })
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

  describe('health records and sharing', () => {
    const signedIn = () => useSession.getState().signIn('mock.t')

    it("fills a folder from that person's claim documents and lab reports only, newest first", () => {
      const records = healthRecordsOf('p-self', seed.claims)
      const claimDocs = seed.claims.filter((c) => c.patientId === 'p-self').flatMap((c) => c.documents)
      const labs = seed.labReports.filter((r) => r.personId === 'p-self')
      expect(records).toHaveLength(claimDocs.length + labs.length)
      expect(records.every((r) => r.personId === 'p-self')).toBe(true)
      expect(records.map((r) => r.date)).toEqual(records.map((r) => r.date).sort().reverse())
      expect(records.find((r) => /discharge/i.test(r.title))?.tag).toBe('Discharge summary')
    })

    it('shares exactly the chosen records, publicly, with first names only', async () => {
      signedIn()
      const [a, , c] = await run(mockApi.healthRecords('p-self'))
      const share = await run(mockApi.createRecordsShare({ personId: 'p-self', recordIds: [a!.id, c!.id], hours: 24 }))
      expect(share.url).toMatch(new RegExp(`/shared/${share.token}$`))
      useSession.getState().signOut() // whoever opens the link has no session
      const shared = await run(mockApi.sharedRecords(share.token))
      expect(shared.records.map((r) => r.id)).toEqual([a!.id, c!.id])
      expect(shared).toMatchObject({ sharedBy: 'Ahmed', personName: 'Ahmed' })
      const file = await run(mockApi.sharedRecordFile(share.token, a!.id))
      expect(file.type).toBe('application/pdf')
      await expect(run(mockApi.sharedRecordFile(share.token, 'rec-not-shared'))).rejects.toMatchObject({ status: 404 })
    })

    it("refuses another person's record ids and an empty choice", async () => {
      signedIn()
      const spouse = await run(mockApi.healthRecords('p-spouse'))
      await expect(
        run(mockApi.createRecordsShare({ personId: 'p-self', recordIds: [spouse[0]!.id], hours: 1 })),
      ).rejects.toMatchObject({ status: 404 })
      await expect(run(mockApi.createRecordsShare({ personId: 'p-self', recordIds: [], hours: 1 }))).rejects.toMatchObject({ status: 400 })
    })

    it('stops opening once expired or stopped', async () => {
      signedIn()
      const [r] = await run(mockApi.healthRecords('p-self'))
      const one = await run(mockApi.createRecordsShare({ personId: 'p-self', recordIds: [r!.id], hours: 1 }))
      const two = await run(mockApi.createRecordsShare({ personId: 'p-self', recordIds: [r!.id], hours: 24 }))
      const now = Date.now()
      const clock = vi.spyOn(Date, 'now').mockReturnValue(now + 2 * 3_600_000)
      try {
        await expect(run(mockApi.sharedRecords(one.token))).rejects.toMatchObject({ status: 404 })
        await expect(run(mockApi.sharedRecords(two.token))).resolves.toBeTruthy()
      } finally {
        clock.mockRestore()
      }
      await run(mockApi.revokeRecordsShare(two.token))
      await expect(run(mockApi.sharedRecords(two.token))).rejects.toMatchObject({ status: 404 })
    })
  })
})
