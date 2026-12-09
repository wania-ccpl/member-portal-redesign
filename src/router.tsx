import { createHashHistory, createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import { queryClient } from '@/lib/query-client'
import { ErrorState, LoadingCards } from '@/components/states'

// prototype/member-portal.html opens from disk (file://), where only #/ addresses work
const fromDisk = import.meta.env.MODE === 'prototype'

export const router = createRouter({
  routeTree,
  ...(fromDisk ? { history: createHashHistory() } : { basepath: import.meta.env.BASE_URL }),
  context: { queryClient },
  // Screens load as separate chunks: show placeholders instead of a blank page while one downloads.
  defaultPendingComponent: () => <LoadingCards />,
  defaultPendingMs: 200,
  defaultErrorComponent: ({ error, reset }) => <ErrorState error={error} onRetry={reset} />,
  defaultPreload: 'intent',
  // page changes run as a View Transition (lib/view-transitions: a tapped card grows into its page); a change of
  // search or filter on the same page does not
  defaultViewTransition: { types: ({ pathChanged }) => (pathChanged ? ['page'] : false) },
  scrollRestoration: true,
})

/** Where the shell's automatic back link can point (prototype autoBack). */
export type BackTarget = { to: '/' | '/claims' | '/hospitals'; label: string }

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
  /** Read by the app shell for every screen under _app (set with `staticData` on the route). */
  interface StaticDataRouteOption {
    /** document.title before " · Crescent Care Member Portal"; a function gets the route params */
    title?: string | ((params: Record<string, string>) => string)
    /** the shell's back link: left out = "Back to Home"; false = none (Home, or the screen draws its own) */
    back?: false | BackTarget
    /** show the phone tab bar (top-level screens only, as in the prototype) */
    tabbar?: boolean
    /** the screen draws its own blue header on phones (the shell hides its header there) */
    band?: boolean
  }
}
