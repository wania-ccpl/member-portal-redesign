import type { MemberApi } from './contract'
import { httpApi } from './http-api'
import { mockApi } from './mock/mock-api'

/** mock until the ccpl-api member module exists; set VITE_API_MODE=live to use it. */
export const API_MODE: 'mock' | 'live' = import.meta.env.VITE_API_MODE === 'live' ? 'live' : 'mock'

export const api: MemberApi = API_MODE === 'live' ? httpApi : mockApi

export type { MemberApi } from './contract'
export * from './types'
export { ApiError, messageOf } from './errors'
