import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    port: 3000,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          // React and the shared helpers get their own chunk, otherwise they end up
          // in a 3D chunk and the entry has to load all of three.js up front.
          if (/commonjsHelpers|vite\/preload-helper/.test(id)) return 'react'
          const pkg = id.replace(/\\/g, '/').split('/node_modules/').pop().match(/^(@[^/]+\/[^/]+|[^/]+)/)?.[1]
          if (!id.includes('node_modules')) return undefined
          if (['react', 'react-dom', 'scheduler'].includes(pkg)) return 'react'
          if (pkg === 'three') return 'three'
          if (['@react-three/rapier', '@dimforge/rapier3d-compat'].includes(pkg)) return 'physics'
          if (['@react-three/fiber', '@react-three/drei'].includes(pkg)) return 'r3f'
          if (pkg === 'gsap') return 'gsap'
          if (['framer-motion', 'motion-dom', 'motion-utils'].includes(pkg)) return 'framer'
          return undefined
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
})
