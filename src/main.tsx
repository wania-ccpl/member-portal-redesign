import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { MotionConfig } from 'motion/react'

// The prototype's type: IBM Plex Sans for text, IBM Plex Mono for codes and numbers (portal.css names both).
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-sans/700.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/500.css'
import '@fontsource/ibm-plex-mono/600.css'

import { setUpPwa } from '@/lib/install'
import { queryClient } from '@/lib/query-client'
import { router } from './router'
import './index.css'
import './styles/app.css'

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
