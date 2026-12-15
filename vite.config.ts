import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const LEGAL_SOURCE = 'src/content/legal.html'

/** Serves the legal text as plain HTML at /legal.html (links given to Meta), from the same file the
 * /legal page renders, so the two can't drift apart. */
function staticLegalPage(): Plugin {
  return {
    name: 'oxxila-static-legal-page',
    configureServer(server) {
      server.middlewares.use('/legal.html', (_req, res) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(readFileSync(LEGAL_SOURCE, 'utf8'))
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'legal.html', source: readFileSync(LEGAL_SOURCE, 'utf8') })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const baseUrl = env.BASE_URL?.trim()

  if (!baseUrl) {
    throw new Error(
      'BASE_URL is missing. Copy .env.example to .env and set BASE_URL to your API URL.',
    )
  }

  const proxyConfig: Record<string, { target: string; changeOrigin: boolean; secure: boolean }> =
    {}

  if (baseUrl.startsWith('http')) {
    const url = new URL(baseUrl)
    const proxyPath = url.pathname.replace(/\/$/, '') || '/api/v1'
    proxyConfig[proxyPath] = {
      target: url.origin,
      changeOrigin: true,
      secure: true,
    }
  }

  return {
    plugins: [react(), tailwindcss(), staticLegalPage()],
    // Expose BASE_URL from `.env` without clobbering Vite's import.meta.env.BASE_URL (app base path).
    define: {
      'import.meta.env.APP_API_BASE_URL': JSON.stringify(baseUrl),
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalizedId = id.replaceAll('\\', '/')

            if (normalizedId.includes('/node_modules/')) {
              if (
                normalizedId.includes('/react/') ||
                normalizedId.includes('/react-dom/') ||
                normalizedId.includes('/react-router/') ||
                normalizedId.includes('/react-router-dom/')
              ) {
                return 'vendor-react'
              }

              if (
                normalizedId.includes('/i18next/') ||
                normalizedId.includes('/react-i18next/') ||
                normalizedId.includes('/i18next-browser-languagedetector/')
              ) {
                return 'vendor-i18n'
              }

              if (normalizedId.includes('/framer-motion/')) {
                return 'vendor-motion'
              }

              if (normalizedId.includes('/lucide-react/')) {
                return 'vendor-icons'
              }
            }
          },
        },
      },
    },
    server: {
      allowedHosts: ['.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app', '.ngrok.io'],
      proxy: proxyConfig,
    },
  }
})
