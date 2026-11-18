import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'

// The ERP's typefaces (Instrument Sans for text, IBM Plex Mono for numbers and codes) plus
// Noto Sans Arabic for Urdu. index.css binds them to variables; nothing else names a family.
import '@fontsource-variable/instrument-sans'
import '@fontsource-variable/noto-sans-arabic'
import '@fontsource/ibm-plex-mono/500.css'

import { queryClient } from '@/lib/query-client'
import { router } from './router'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
