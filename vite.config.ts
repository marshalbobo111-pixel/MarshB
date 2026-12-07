import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/react/') || id.includes('/node_modules/react-dom/') || id.includes('/node_modules/react-router')) {
            return 'vendor-react'
          }
          if (id.includes('/node_modules/firebase/') && (id.includes('/auth/') || id.includes('/app/'))) {
            return 'vendor-firebase-app-auth'
          }
          if (id.includes('/node_modules/firebase/') && id.includes('/firestore/')) {
            return 'vendor-firebase-firestore'
          }
          return undefined
        },
      },
    },
  },
})