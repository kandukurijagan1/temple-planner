/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_ANDROID_API_BASE_URL?: string;
  readonly VITE_ALLOW_DEV_HTTP?: string;
  readonly VITE_ENABLE_VOICE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
