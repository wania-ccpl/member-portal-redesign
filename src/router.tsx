import { createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import { queryClient } from '@/lib/query-client'
import { LoadingCards } from '@/components/ui'

export const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  context: { queryClient },
  // Screens load as separate chunks: show placeholders instead of a blank page while one downloads.
  defaultPendingComponent: () => <div className="mx-auto max-w-[var(--shell-max)] px-4 pt-8 sm:px-6"><LoadingCards /></div>,
  defaultPendingMs: 200,
  defaultPreload: 'intent',
  scrollRestoration: true,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
