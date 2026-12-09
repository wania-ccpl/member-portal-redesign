import type { QueryClient } from '@tanstack/react-query'
import { Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import { Toaster } from 'sonner'
import { PreviewBar } from '@/components/whitelabel/preview-bar'
import { useTheme } from '@/lib/theme'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Root,
  notFoundComponent: () => <div className="card empty-state">Page not found.</div>,
})

function Root() {
  const { theme } = useTheme()
  return (
    <>
      <Outlet />
      {/* white label: an admin looking at this account gets the way back (and, in a preview, the looks) */}
      <PreviewBar />
      <Toaster
        position="bottom-right"
        offset={24}
        mobileOffset={{ bottom: 80 }}
        theme={theme}
        richColors
        closeButton
        toastOptions={{ style: { fontFamily: 'var(--font-ui)', fontSize: 13.5 } }}
      />
    </>
  )
}
