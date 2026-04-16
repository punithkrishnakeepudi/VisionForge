import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:7071',
        changeOrigin: true,
      },
      '/data': {
        target: 'http://localhost:7071',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:7071',
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
