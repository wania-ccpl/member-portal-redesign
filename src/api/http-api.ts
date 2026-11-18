/*
  The real member API: ccpl-api's member module under /api/member (proposed paths; to be agreed with the
  backend). The token travels in the Authorization header only; no CNIC, ID or personal data is ever put
  in a URL. Responses are the shapes in ./types.
*/
import type { MemberApi } from './contract'
import { ApiError } from './errors'
import { useSession } from '@/store/session'

const BASE = '/api/member'

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = useSession.getState().token
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'network', 'We can’t reach Crescent Care right now. Check your connection and try again.')
  }
  if (res.status === 401) {
    useSession.getState().signOut()
    throw new ApiError(401, 'unauthenticated', 'Your session has ended. Please sign in again.')
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { code?: string; message?: string } | null
    throw new ApiError(res.status, data?.code ?? 'error', data?.message ?? 'Something went wrong. Please try again.')
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T)
}

export const httpApi: MemberApi = {
  signIn: (cnic, password) => call('POST', '/auth/sign-in', { cnic, password }),
  verifyDeviceOtp: (challengeId, code) => call('POST', '/auth/verify-device', { challengeId, code }),
  requestPasswordReset: (cnic) => call('POST', '/auth/forgot-password', { cnic }),
  getActivation: (token) => call('POST', '/auth/activation', { token }),
  completeActivation: (token, code, password) => call('POST', '/auth/activate', { token, code, password }),
  signOut: () => call('POST', '/auth/sign-out'),
  changePassword: (current, next) => call('POST', '/auth/change-password', { current, next }),

  me: () => call('GET', '/me'),
  family: () => call('GET', '/family'),
  policies: () => call('GET', '/policies'),
  usage: (policyId) => call('GET', `/policies/${encodeURIComponent(policyId)}/usage`),
  devices: () => call('GET', '/devices'),
  signOutDevice: (id) => call('DELETE', `/devices/${encodeURIComponent(id)}`),
  changeRequests: () => call('GET', '/change-requests'),
  requestChange: (field, value) => call('POST', '/change-requests', { field, value }),

  claims: (policyId) => call('GET', `/policies/${encodeURIComponent(policyId)}/claims`),
  claim: (id) => call('GET', `/claims/${encodeURIComponent(id)}`),
  checkClaim: (input) => call('POST', '/claims/check', input),
  submitClaim: (input) => call('POST', '/claims', input),
  uploadMissingDocuments: (claimId, files) => call('POST', `/claims/${encodeURIComponent(claimId)}/documents`, { files }),

  hospitals: () => call('GET', '/hospitals'),

  notifications: () => call('GET', '/notifications'),
  markNotificationsRead: (ids) => call('POST', '/notifications/read', { ids }),

  tickets: () => call('GET', '/tickets'),
  createTicket: (input) => call('POST', '/tickets', input),
  replyTicket: (id, body) => call('POST', `/tickets/${encodeURIComponent(id)}/messages`, { body }),

  consultHandover: () => call('POST', '/consult/handover'),
}
