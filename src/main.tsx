import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { MotionConfig } from 'motion/react'

// Type, from the CCPL ERP design system (2026-12-09): Instrument Sans for everything people read, IBM Plex Mono
// for eyebrows, IDs, figures and counts.
import '@fontsource-variable/instrument-sans'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'

import { setUpPwa } from '@/lib/install'
import { queryClient } from '@/lib/query-client'
import { router } from './router'
import './index.css'
import './styles/app.css'
import './styles/navy.css'
import './styles/motion.css'
import './styles/refresh.css' // the reference-style colours and boxes sit on top of the sheets above
import './styles/desk.css' // the laptop frame and the guest Home (>= 1024px only)
import './styles/palette.css' // the colours, light and dark, for every screen size
import './styles/phone.css' // phones and tablets in the laptop dashboard's look (< 1024px only)
import './styles/whitelabel.css' // white label: the admin's preview bar (colours come from the server's /wl/theme.css)
import './styles/ds.css' // type, corners, shadows and focus from the CCPL ERP design system
import './styles/interact.css' // last: screen transitions, small touches and gestures (calm: 150-300ms, off with reduced motion)
import { installViewTransitions } from '@/lib/view-transitions'

installViewTransitions()

setUpPwa()

// #app, not #root: portal.css scopes its type and motion rules to #app, as the prototype does.
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </MotionConfig>
  </StrictMode>,
)
