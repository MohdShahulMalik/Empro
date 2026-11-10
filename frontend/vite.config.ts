import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Where the dev server should proxy API requests. Override with
  // VITE_PROXY_TARGET in frontend/.env if the backend isn't on 3100.
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://localhost:3100'

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
