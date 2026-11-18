import type { QueryClient } from '@tanstack/react-query'
import { Link, Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import { Toaster } from 'sonner'
import { useTheme } from '@/lib/theme'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Root,
  notFoundComponent: () => (
    <div className="mx-auto mt-24 max-w-md px-4 text-center">
      <p className="mp-h2">Page not found</p>
      <p className="mp-sub mt-2">This page doesn&rsquo;t exist. <Link to="/">Go to Home</Link></p>
    </div>
  ),
})

function Root() {
  const { theme } = useTheme()
  return (
    <>
      <Outlet />
      <Toaster position="top-center" theme={theme} richColors closeButton toastOptions={{ style: { fontFamily: 'var(--font-ui)' } }} />
    </>
  )
}
