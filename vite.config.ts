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

/** Files each address needs beyond the entry, asked for with the HTML instead of after the app has started. */
const EARLY = { home: 'src/pages/LandingPage.tsx', product: 'src/pages/ProductPage.tsx', ar: 'src/i18n/texts/shop.ar.ts', en: 'src/i18n/texts/shop.en.ts' }
const HOME_PHOTO = /hero-collage[^/]*\.webp$/

function earlyFiles(): Plugin {
  return {
    name: 'oxxila-early-files',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle = {} }) {
        const lists = Object.fromEntries(
          Object.entries(EARLY).map(([name, source]) => {
            const entry = Object.values(bundle).find((file) => file.type === 'chunk' && file.facadeModuleId?.replaceAll('\\', '/').endsWith(source))
            if (!entry) throw new Error(`${source} has no chunk of its own; update EARLY in vite.config.ts`)
            const files = new Set<string>()
            const add = (fileName: string) => {
              const file = bundle[fileName]
              if (file?.type !== 'chunk' || files.has(fileName) || html.includes(fileName)) return
              files.add(fileName)
              file.imports.forEach(add)
            }
            add(entry.fileName)
            return [name, [...files]]
          }),
        )
        const photo = Object.keys(bundle).find((file) => HOME_PHOTO.test(file))
        const script = `(function(){var f=${JSON.stringify(lists)},p=location.pathname.replace(/^\\/en(?=\\/|$)/,''),l=f[document.documentElement.lang==='en'?'en':'ar'];` +
          `if(p===''||p==='/')l=l.concat(f.home);else if(p.indexOf('/products/')===0)l=l.concat(f.product);` +
          `function a(r,h,t){var e=document.createElement('link');e.rel=r;e.href='/'+h;if(t){e.as=t;e.fetchPriority='high'}else e.crossOrigin='';document.head.appendChild(e)}` +
          `l.forEach(function(h){a('modulepreload',h)});${photo ? `if(p===''||p==='/')a('preload',${JSON.stringify(photo)},'image');` : ''}})()`
        return html.replace('</head>', () => `  <script>${script}</script>\n  </head>`)
      },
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
    plugins: [react(), tailwindcss(), staticLegalPage(), earlyFiles()],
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
                normalizedId.includes('/react-i18next/')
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
