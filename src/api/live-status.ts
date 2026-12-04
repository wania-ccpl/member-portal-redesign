/*
  Live claim status: ccpl-api pushes { type: "claim", claimNo } on GET /api/member/stream (server-sent events) whenever
  one of the member's claims changes status. The event carries no status: the portal reloads the claim through the
  normal API, so it always shows the status as the member view maps it.

  Read with fetch (not EventSource) so the token stays in the Authorization header, never in a URL.
  The demo (mock) mode has no stream; screens there refresh on focus as usual.
*/
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { toast } from 'sonner'
import { API_MODE, api } from '@/api'
import { qk } from '@/api/queries'
import type { Claim } from '@/api/types'
import { ST } from '@/lib/claim-status'
import { useSession } from '@/store/session'

export type LiveEvent = { type: 'ready' } | { type: 'claim'; claimNo: string }

/** Splits a server-sent-events buffer into complete events' data and the unfinished rest. Comments (": ping") are skipped. */
export function readEvents(buffer: string): { events: LiveEvent[]; rest: string } {
  const parts = buffer.replace(/\r\n/g, '\n').split('\n\n')
  const rest = parts.pop() ?? ''
  const events: LiveEvent[] = []
  for (const part of parts) {
    const data = part
      .split('\n')
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).trimStart())
      .join('\n')
    if (!data) continue
    try {
      events.push(JSON.parse(data) as LiveEvent)
    } catch {
      // not ours; ignore
    }
  }
  return { events, rest }
}

const RETRY_FIRST_MS = 2_000
const RETRY_MAX_MS = 30_000

/** Mounted once inside the signed-in layout. */
export function useLiveClaimStatus() {
  const qc = useQueryClient()
  const token = useSession((s) => s.token)

  useEffect(() => {
    if (API_MODE !== 'live' || !token) return
    const stop = new AbortController()

    const known = (claimNo: string): Claim | undefined =>
      qc.getQueryData<Claim>(qk.claim(claimNo)) ??
      qc
        .getQueriesData<Claim[]>({ queryKey: ['claims'] })
        .flatMap(([, list]) => list ?? [])
        .find((c) => c.claimNo === claimNo)

    const onClaim = async (claimNo: string) => {
      const before = known(claimNo)?.status
      const claim = await api.claim(claimNo)
      qc.setQueryData(qk.claim(claimNo), claim)
      void qc.invalidateQueries({ queryKey: qk.claims(claim.policyId) })
      void qc.invalidateQueries({ queryKey: qk.utilization(claim.policyId) })
      // several internal steps show as one member status; only tell the member when what they see changes
      if (before && before !== claim.status) toast(`Claim ${claimNo}: ${ST[claim.status].label}`)
    }

    const run = async () => {
      let wait = RETRY_FIRST_MS
      while (!stop.signal.aborted) {
        try {
          const res = await fetch('/api/member/stream', {
            headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` },
            signal: stop.signal,
          })
          if (res.status === 401) return useSession.getState().signOut()
          if (!res.ok || !res.body) throw new Error(`stream ${res.status}`)
          const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
          let buffer = ''
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            const read = readEvents(buffer + value)
            buffer = read.rest
            for (const e of read.events) {
              if (e.type === 'ready') {
                wait = RETRY_FIRST_MS
                // (re)connected: catch up on anything that changed while the stream was down
                void qc.invalidateQueries({ queryKey: ['claims'] })
                void qc.invalidateQueries({ queryKey: ['claim'] })
              } else if (e.type === 'claim') {
                onClaim(e.claimNo).catch(() => undefined)
              }
            }
          }
        } catch {
          if (stop.signal.aborted) return
        }
        // the server closes the stream when the login expires, or the network dropped: try again, slower each time
        await new Promise((r) => setTimeout(r, wait))
        wait = Math.min(wait * 2, RETRY_MAX_MS)
      }
    }
    void run()
    return () => stop.abort()
  }, [qc, token])
}
