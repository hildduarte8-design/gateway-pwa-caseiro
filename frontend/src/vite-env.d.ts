/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_VAPID_PUBLIC_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module 'vite-plugin-pwa' {
  import { Plugin } from 'vite'
  export function VitePWA(options?: any): Plugin
}

declare module 'virtual:pwa-register/react' {
  export function useRegisterSW(options?: {
    onRegistered?: (registration: ServiceWorkerRegistration | undefined) => void
    onRegisterError?: (error: unknown) => void
  }): {
    needRefresh: [boolean, (refresh: boolean) => void]
    offlineReady: [boolean, (ready: boolean) => void]
    updateServiceWorker: (reloadPage?: boolean) => Promise<void>
  }
}
