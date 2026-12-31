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
const EARLY = { home: 'src/pages/LandingPage.tsx', product: 'src/pages/ProductPage.tsx', shop: 'src/pages/ShopPage.tsx', categories: 'src/pages/CategoriesPage.tsx', cart: 'src/pages/CartPage.tsx', checkout: 'src/pages/PaymentPage.tsx', zones: 'src/i18n/locales/ar/zones.json', ar: 'src/i18n/texts/shop.ar.ts', en: 'src/i18n/texts/shop.en.ts' }
const HOME_PHOTO = /hero-collage[^/]*\.webp$/
const FIRST_SCREEN = 'src/boot/firstScreen'
const PAY_TEXTS = ['title', 'guestNote', 'guestSignIn', 'shippingTitle', 'name', 'phoneLabel']

/** Texts and colours of the first screen, from the files the app itself reads. */
function firstScreenValues(photo?: string) {
  const texts = (language: string) => {
    const { home, cart, checkout } = JSON.parse(readFileSync(`src/i18n/locales/${language}/common.json`, 'utf8'))
    return { title: home.hero.title, subtitle: home.hero.subtitle, cart: cart.title, pay: Object.fromEntries(PAY_TEXTS.map((name) => [name, checkout.payment[name]])) }
  }
  const bars = Object.fromEntries([...readFileSync('src/utils/topBar.ts', 'utf8').matchAll(/^ {2}(\w+): \{ bg: '([^']+)'/gm)].map(([, name, bg]) => [name, bg]))
  if (!bars.violet) throw new Error('The top bar colours were not found in src/utils/topBar.ts')
  return JSON.stringify({ photo: photo && `/${photo}`, ar: texts('ar'), en: texts('en'), bars }).replace(/</g, '\\u003c')
}

/** A file of src/boot as it goes into index.html. */
const bootScript = (file: string, name: string, value: string) =>
  readFileSync(file, 'utf8').replace(/^\/\/.*\r?\n/gm, '').replace(name, () => value)

function earlyFiles(apiUrl: string): Plugin {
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
          `if(p===''||p==='/')l=l.concat(f.home);else if(p.indexOf('/products/')===0)l=l.concat(f.product);else if(/^\\/shop\\/?$/.test(p))l=l.concat(f.shop);else if(/^\\/categories\\/?$/.test(p))l=l.concat(f.categories);else if(/^\\/cart\\/?$/.test(p))l=l.concat(f.cart);else if(/^\\/checkout\\/payment\\/?$/.test(p))l=l.concat(f.checkout,document.documentElement.lang==='en'?[]:f.zones);` +
          `l.forEach(function(h){var e=document.createElement('link');e.rel='modulepreload';e.href='/'+h;e.crossOrigin='';document.head.appendChild(e)})})()`
        // Asked for before any script, so the page's main photo is the first thing to arrive. On the home page the server
        // turns this tag into the request itself (homePhotoPreload in services/seo/html.js); the script covers the rest.
        const photoFirst = photo
          ? `<meta name="home-photo" content="/${photo}" />\n    <script>(function(){var m=document.querySelector('meta[name="home-photo"]');if(!m||!/^\\/(en\\/?)?$/.test(location.pathname))return;var e=document.createElement('link');e.rel='preload';e.as='image';e.fetchPriority='high';e.href=m.content;document.head.appendChild(e)})()</script>`
          : ''
        // The styles move below the first screen: the browser draws what is above them without waiting, and the app
        // (a module script) still starts only after they are in.
        const styles: string[] = []
        const head = html.replace(/\s*<link rel="stylesheet"[^>]*>/g, (tag) => {
          styles.push(tag.trim())
          return ''
        })
        if (!styles.length) throw new Error('index.html has no stylesheet to move; check earlyFiles in vite.config.ts')
        // Pages bring their own styles into <head>, above the moved ones. The first mention of a layer sets its rank, so the
        // ranks are written down before any of them; without this the reset wipes the spacing of the partners' dashboard.
        const main = bundle[/href="\/([^"]+)"/.exec(styles[0])?.[1] ?? '']
        const layers = main?.type === 'asset' ? [...new Set([...String(main.source).matchAll(/@layer ([\w-]+)\{/g)].map(([, name]) => name))] : []
        if (layers.indexOf('base') < 0 || layers.indexOf('base') > layers.indexOf('components')) throw new Error(`Unexpected style layers in the main stylesheet: ${layers.join(', ')}`)
        const drawing = bootScript(`${FIRST_SCREEN}.js`, '__BUILD__', firstScreenValues(photo))
        return head
          .replace(/<meta name="viewport"[^>]*>/, (tag) => `${tag}\n    ${photoFirst}`)
          .replace('</head>', () => `  <script>${['earlyCart', 'earlyCheckout'].map((name) => bootScript(`src/boot/${name}.js`, '__API__', JSON.stringify(apiUrl.replace(/\/+$/, '')))).join('')}</script>
    <style>@layer ${layers.join(', ')};\n${readFileSync(`${FIRST_SCREEN}.css`, 'utf8')}</style>\n    <script>${script}</script>\n  </head>`)
          .replace('<noscript>', () => `<script>${drawing}</script>\n    ${styles.join('\n    ')}\n    <noscript>`)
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
    plugins: [react(), tailwindcss(), staticLegalPage(), earlyFiles(baseUrl)],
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
