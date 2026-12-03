import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/errors'
import { useSession } from '@/store/session'

const isClientError = (err: unknown) => err instanceof ApiError && err.status >= 400 && err.status < 500

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: true,
      // Never retry an auth, not-found or validation error; retry network blips and server errors twice.
      retry: (count, err) => !isClientError(err) && count < 2,
    },
  },
})

// However the session ends (sign out, idle timeout, a 401), drop every cached member record with it.
useSession.subscribe((s, prev) => {
  if (prev.token && !s.token) queryClient.clear()
})
