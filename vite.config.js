import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(() => {

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        // The backend moved from Convex to Supabase; this keeps the useQuery/useMutation API.
        'convex/react': fileURLToPath(new URL('./src/shared/lib/backend/convex-react.js', import.meta.url)),
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@convex': fileURLToPath(new URL('./convex', import.meta.url)),
      },
    },
    server: { port: 4000 },
    build: {
      rollupOptions: {
        // Two apps: the full ERP, and the standalone, installable chess app at /chess/.
        input: {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          chess: fileURLToPath(new URL('./chess/index.html', import.meta.url)),
        },
      },
    },
  }
})
