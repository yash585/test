/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Where the backend API lives. Default `/api` (same origin). */
  readonly VITE_API_BASE?: string;
  /** `mock` runs the app on the in-browser mock service and sample data (no backend needed). Default: the real backend. */
  readonly VITE_AUTH?: string;
}
