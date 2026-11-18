/*
  TanStack Query hooks over the member API: one place for query keys, cache times and invalidation,
  so screens never call `api` directly.
*/
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { api } from '@/api'
import type { ChangeRequest, ID, NewClaimInput, Policy, TicketCategory } from '@/api/types'
import { useSession } from '@/store/session'

export const qk = {
  me: ['me'] as const,
  family: ['family'] as const,
  policies: ['policies'] as const,
  usage: (id: ID) => ['usage', id] as const,
  claims: (policyId: ID) => ['claims', policyId] as const,
  claim: (id: ID) => ['claim', id] as const,
  hospitals: ['hospitals'] as const,
  notifications: ['notifications'] as const,
  tickets: ['tickets'] as const,
  devices: ['devices'] as const,
  changeRequests: ['change-requests'] as const,
}

export const useMe = () => useQuery({ queryKey: qk.me, queryFn: api.me, staleTime: 5 * 60_000 })
export const useFamily = () => useQuery({ queryKey: qk.family, queryFn: api.family, staleTime: 5 * 60_000 })
export const usePolicies = () => useQuery({ queryKey: qk.policies, queryFn: api.policies, staleTime: 5 * 60_000 })
// Balances change when a claim is approved: never cache them for long.
export const useUsage = (policyId: ID | undefined) =>
  useQuery({ queryKey: qk.usage(policyId ?? ''), queryFn: () => api.usage(policyId!), enabled: !!policyId, staleTime: 30_000 })
export const useClaims = (policyId: ID | undefined) =>
  useQuery({ queryKey: qk.claims(policyId ?? ''), queryFn: () => api.claims(policyId!), enabled: !!policyId, staleTime: 30_000 })
export const useClaim = (id: ID) => useQuery({ queryKey: qk.claim(id), queryFn: () => api.claim(id), staleTime: 30_000 })
export const useHospitals = () => useQuery({ queryKey: qk.hospitals, queryFn: api.hospitals, staleTime: 60 * 60_000 })
export const useNotifications = () =>
  useQuery({ queryKey: qk.notifications, queryFn: api.notifications, refetchInterval: 60_000 })
export const useTickets = () => useQuery({ queryKey: qk.tickets, queryFn: api.tickets })
export const useDevices = () => useQuery({ queryKey: qk.devices, queryFn: api.devices })
export const useChangeRequests = () => useQuery({ queryKey: qk.changeRequests, queryFn: api.changeRequests })

/** All claims across the member's policies, newest first (Home, notifications). */
export function useAllClaims() {
  const policies = usePolicies().data
  const ids = policies?.map((p) => p.id) ?? []
  return useQuery({
    queryKey: ['claims', 'all', ...ids],
    queryFn: async () => (await Promise.all(ids.map((id) => api.claims(id)))).flat().sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    enabled: ids.length > 0,
    staleTime: 30_000,
  })
}

/**
 * The policy picked in the switcher. Falls back to the first active policy, and repairs a remembered
 * choice that is no longer on the account.
 */
export function useCurrentPolicy(): { policy: Policy | undefined; policies: Policy[]; isLoading: boolean } {
  const { data, isLoading } = usePolicies()
  const policyId = useSession((s) => s.policyId)
  const setPolicyId = useSession((s) => s.setPolicyId)
  const policies = useMemo(() => data ?? [], [data])
  const policy = policies.find((p) => p.id === policyId) ?? policies.find((p) => p.status === 'active') ?? policies[0]
  useEffect(() => {
    if (policy && policy.id !== policyId) setPolicyId(policy.id)
  }, [policy, policyId, setPolicyId])
  return { policy, policies, isLoading }
}

export function useSubmitClaim() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: NewClaimInput) => api.submitClaim(input),
    onSuccess: (claim) => {
      qc.invalidateQueries({ queryKey: ['claims'] })
      qc.invalidateQueries({ queryKey: qk.notifications })
      qc.setQueryData(qk.claim(claim.id), claim)
    },
  })
}

export function useUploadMissing(claimId: ID) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (files: Parameters<typeof api.uploadMissingDocuments>[1]) => api.uploadMissingDocuments(claimId, files),
    onSuccess: (claim) => {
      qc.setQueryData(qk.claim(claimId), claim)
      qc.invalidateQueries({ queryKey: ['claims'] })
      qc.invalidateQueries({ queryKey: qk.notifications })
    },
  })
}

export function useMarkRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: ID[] | 'all') => api.markNotificationsRead(ids),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.notifications }),
  })
}

export function useCreateTicket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { category: TicketCategory; subject: string; body: string; claimId: ID | null }) => api.createTicket(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.tickets }),
  })
}

export function useReplyTicket() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: ID; body: string }) => api.replyTicket(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.tickets }),
  })
}

export function useRequestChange() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ field, value }: { field: ChangeRequest['field']; value: string }) => api.requestChange(field, value),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.changeRequests }),
  })
}

export function useSignOutDevice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: ID) => api.signOutDevice(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.devices }),
  })
}
