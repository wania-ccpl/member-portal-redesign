/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_MODE?: 'mock' | 'live'
  readonly VITE_CONSULT_APP_URL?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
