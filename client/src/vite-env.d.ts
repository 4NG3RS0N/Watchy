/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PLAYER_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
