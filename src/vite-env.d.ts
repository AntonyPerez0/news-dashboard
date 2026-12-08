/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;
declare const __BUILD_ID__: string;
declare const __BUILD_TIME__: number;

interface ImportMetaEnv {
  /** "static": read data/*.json only, never the live /api (see src/api.ts). */
  readonly VITE_DATA_SOURCE?: string;
}
