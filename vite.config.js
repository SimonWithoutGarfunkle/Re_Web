import { defineConfig, loadEnv } from 'vite'
import process from 'node:process'
import react from '@vitejs/plugin-react'
import { API_ORIGIN } from './src/api/config.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_ORIGIN || API_ORIGIN
  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          secure: true,
        },
        '/gaming': {
          target,
          changeOrigin: true,
          secure: true,
        },
      },
    },
  }
})
