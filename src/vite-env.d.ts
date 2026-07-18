/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_IMAGE_TO_3D_PROVIDER?:
    | 'mock'
    | 'meshy'
    | 'tripo'
    | 'customBackend';
  readonly VITE_BACKEND_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
