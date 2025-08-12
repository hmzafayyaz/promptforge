/* eslint-disable no-undef */
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load only VITE_-prefixed vars
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  const apiBase  = env.VITE_API_BASE   || '/api';
  const hfApiUrl = env.VITE_HF_API_URL  || 'https://api-inference.huggingface.co';

  const proxyConfig = {
    [apiBase]: {
      target:       hfApiUrl,
      changeOrigin: true,
      secure:       true,
      rewrite:      (path) => path.replace(new RegExp(`^${apiBase}`), '')
    }
  };

  return {
    plugins: [react()],
    server:  { proxy: proxyConfig },
    preview: { proxy: proxyConfig }
  };
});