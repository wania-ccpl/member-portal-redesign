import type { MemberApi } from './contract'
import { httpApi } from './http-api'
import { mockApi } from './mock/mock-api'

/** live with `npm run dev:live` (vite --mode live) or VITE_API_MODE=live; otherwise the in-browser demo (mock). */
export const API_MODE: 'mock' | 'live' =
  import.meta.env.VITE_API_MODE === 'live' || import.meta.env.MODE === 'live' ? 'live' : 'mock'

export const api: MemberApi = API_MODE === 'live' ? httpApi : mockApi

export type { MemberApi } from './contract'
export * from './types'
export { ApiError, messageOf } from './errors'
