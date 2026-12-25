import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    proxy: {
      // 将 /api/dify/* 转发到 Dify 官方 API，规避浏览器跨域限制
      '/api/dify': {
        target: 'https://api.dify.ai/v1',
        changeOrigin: true,
        secure: true,
        timeout: 120_000,
        proxyTimeout: 120_000,
        rewrite: (path) => path.replace(/^\/api\/dify/, ''),
      },
    },
  },
})
