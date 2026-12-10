/*
  The real member API: ccpl-api's member module under /api/member (docs/member-portal-design.md, section 5).
  The token travels in the Authorization header only; no CNIC or personal data is put in a URL (ids in paths
  and queries are opaque record ids). Responses are the shapes in ./types.
*/
import type { MemberApi } from './contract'
import { ApiError } from './errors'
import type { ID } from './types'
import { useSession } from '@/store/session'
import { BRAND } from '@/lib/whitelabel'

const BASE = '/api/member'
const TIMEOUT_MS = 30_000
const OFFLINE = `We can’t reach ${BRAND.name} right now. Check your connection and try again.`

type Body = Record<string, unknown> | FormData

/** `open`: a public call (a shared-records link) that sends no token and never ends the member's session. */
async function send(method: string, path: string, body?: Body, open = false): Promise<Response> {
  const token = open ? null : useSession.getState().token
  const json = body !== undefined && !(body instanceof FormData)
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(json ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      // FormData sets its own multipart boundary header
      body: body === undefined ? undefined : json ? JSON.stringify(body) : (body as FormData),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new ApiError(0, 'network', OFFLINE)
  }
  // On /auth a 401 is a wrong CNIC or password, not an ended session: let the server's message through.
  if (res.status === 401 && !open && !path.startsWith('/auth/')) {
    useSession.getState().signOut()
    throw new ApiError(401, 'unauthenticated', 'Your session has ended. Please sign in again.')
  }
  if (!res.ok) {
    // ccpl-api errors: { success: false, error: { name, message, info } }; `info` is the member-facing sentence
    const data = (await res.json().catch(() => null)) as { error?: { name?: string; info?: string } } | null
    const err = data?.error
    throw new ApiError(res.status, err?.name ?? 'error', err?.info ?? FALLBACK[res.status] ?? 'Something went wrong. Please try again.')
  }
  return res
}

/** Used when the server sends no sentence of its own (e.g. a body that failed validation). */
const FALLBACK: Record<number, string> = {
  400: 'Please check the details and try again.',
  429: 'Too many attempts. Please wait a few minutes and try again.',
}

/** ccpl-api wraps every result as { success: true, data } */
async function call<T>(method: string, path: string, body?: Body, open = false): Promise<T> {
  const res = await send(method, path, body, open)
  if (res.status === 204) return undefined as T
  const json = (await res.json()) as { data?: T }
  return json.data as T
}

const seg = (id: ID) => encodeURIComponent(id)

function form(fields: Record<string, string | number | string[] | undefined>, files: File[]): FormData {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined) continue
    if (Array.isArray(v)) v.forEach((x) => fd.append(k, x))
    else fd.append(k, String(v))
  }
  files.forEach((f) => fd.append('files', f, f.name))
  return fd
}

export const httpApi: MemberApi = {
  signIn: (cnic, password) => call('POST', '/auth/login', { cnic, password }),
  activate: (cnic, name, password) => call('POST', '/auth/activate', { cnic, name, password }),
  resetPassword: (cnic, name, password) => call('POST', '/auth/reset', { cnic, name, password }),
  signUp: (input) => call('POST', '/auth/signup', { ...input }),
  signOut: () => call('POST', '/auth/logout'),

  me: () => call('GET', '/me'),
  utilization: (policyId) => call('GET', `/policies/${seg(policyId)}/utilization`),
  salientFeatures: (policyId) => call('GET', `/policies/${seg(policyId)}/salient-features`),
  salientPdf: async (policyId) => (await send('GET', `/policies/${seg(policyId)}/salient-features/pdf`)).blob(),
  logoFile: async (url) => (await send('GET', url.slice(BASE.length))).blob(),

  // POST, so a height and weight never sit in a URL
  bmi: (input) => call('POST', '/bmi', { ...input }),

  claims: (policyId) => call('GET', `/claims?policy_id=${seg(policyId)}`),
  claim: (claimNo) => call('GET', `/claims/${seg(claimNo)}`),
  documentFile: async (documentId) => (await send('GET', `/documents/${seg(documentId)}/file`)).blob(),
  claimOptions: (policyId, personId) => call('GET', `/policies/${seg(policyId)}/claim-options?person=${seg(personId)}`),
  submitClaim: ({ files, benefitCodes, ...fields }) => call('POST', '/claims', form({ ...fields, benefitCodes }, files)),
  sendDocuments: (claimNo, files) => call('POST', `/claims/${seg(claimNo)}/documents`, form({}, files)),

  hospitals: () => call('GET', '/hospitals'),
  doctors: (hospitalId, specialty) => call('GET', `/hospitals/${seg(hospitalId)}/doctors?specialty=${encodeURIComponent(specialty)}`),
  appointments: () => call('GET', '/appointments'),
  requestAppointment: (input) => call('POST', '/appointments', { ...input }),

  notifications: () => call('GET', '/notifications'),
  markNotificationsRead: (ids) => call('POST', '/notifications/read', { ids }),

  // Health records. Proposed paths, to agree with the backend team. /shared/* is public: the token in the path is
  // the only key, so the server must make it long and random, expire it and stop it on revoke.
  healthRecords: (personId) => call('GET', `/health-records?person=${seg(personId)}`),
  recordFile: async (recordId) => (await send('GET', `/health-records/${seg(recordId)}/file`)).blob(),
  createRecordsShare: (input) => call('POST', '/health-records/shares', { ...input }),
  revokeRecordsShare: (token) => call('DELETE', `/health-records/shares/${seg(token)}`),
  sharedRecords: (token) => call('GET', `/shared/${seg(token)}`, undefined, true),
  sharedRecordFile: async (token, recordId) =>
    (await send('GET', `/shared/${seg(token)}/files/${seg(recordId)}`, undefined, true)).blob(),
}
