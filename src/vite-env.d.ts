/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend address, e.g. http://localhost:4000/api */
  readonly VITE_API_URL?: string;
  /** "true" (default) uses the sample data; "false" uses the real backend. */
  readonly VITE_USE_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
