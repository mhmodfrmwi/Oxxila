// src/lib/tracking.ts: Meta Pixel and, when the dashboard has their ids, Google Analytics and Tag
// Manager. Runs on storefront pages only. Meta events are also sent by our server with the same
// event id (services/metaCapi.js in the API), and Meta counts each pair once.
import { currentRoutePath } from '../config/languagePath'
import { STORAGE_KEYS } from '../config/storage'
import { apiRequest } from './api'

interface TrackingConfig {
  metaPixelId: string
  ga4Id: string
  gtmId: string
  serverEvents: boolean
  catalogIds: Record<string, string>
}

export interface TrackedLine {
  product: string
  name?: string
  quantity: number
  price: number
}

type EventName = 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase'
type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void
  queue: unknown[][]
  push: Fbq
  loaded: boolean
  version: string
  disablePushState: boolean
}

declare global {
  interface Window {
    fbq?: Fbq
    _fbq?: Fbq
    dataLayer?: unknown[]
  }
}

const GA_NAMES: Record<EventName, string> = {
  ViewContent: 'view_item',
  AddToCart: 'add_to_cart',
  InitiateCheckout: 'begin_checkout',
  Purchase: 'purchase',
}

// Dashboards, and pages whose address can hold a one-time code, are never reported.
const PRIVATE = /^\/(admin|partners\/app|partners\/onboarding|forgot-password|reset-password|change-password|payment-callback)(\/|$)/
export const isTrackedPath = (path: string) => !PRIVATE.test(path)

let config: Promise<TrackingConfig | null> | null = null

function addScript(src: string) {
  // While developing, events stay in window.fbq.queue and never reach the real ad account.
  if (import.meta.env.DEV) return
  void pageSettled().then(() => {
    const script = document.createElement('script')
    script.async = true
    script.src = src
    document.head.append(script)
  })
}

const SETTLE_MS = 2500
let settled: Promise<void> | undefined

/**
 * The trackers are ~400 KB and used to compete with the product photo. They start at the first touch,
 * scroll or key, or shortly after the page has loaded; events sent before that wait in their queues.
 */
function pageSettled() {
  settled ??= new Promise<void>((resolve) => {
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    const go = () => {
      for (const name of events) window.removeEventListener(name, go)
      resolve()
    }
    for (const name of events) window.addEventListener(name, go, { passive: true, once: true })
    if (document.readyState === 'complete') window.setTimeout(go, SETTLE_MS)
    else window.addEventListener('load', () => window.setTimeout(go, SETTLE_MS), { once: true })
  })
  return settled
}

function startPixel(id: string) {
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue.push(args)
  }) as Fbq
  fbq.queue = []
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  // We send PageView ourselves on each page; without this Meta would count some of them twice.
  fbq.disablePushState = true
  window.fbq = fbq
  window._fbq = fbq
  addScript('https://connect.facebook.net/en_US/fbevents.js')
  // No automatic collection of button texts and form fields: only the events below.
  fbq('set', 'autoConfig', false, id)
  fbq('init', id)
}

// gtag.js reads `arguments` objects, not arrays.
function gtag(...args: unknown[]) {
  void args
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer?.push(arguments)
}

function start(settings: TrackingConfig) {
  if (settings.metaPixelId) startPixel(settings.metaPixelId)
  if (settings.ga4Id || settings.gtmId) window.dataLayer = window.dataLayer ?? []
  if (settings.ga4Id) {
    addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(settings.ga4Id)}`)
    gtag('js', new Date())
    gtag('config', settings.ga4Id, { send_page_view: false })
  }
  if (settings.gtmId) {
    window.dataLayer?.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(settings.gtmId)}`)
  }
}

/** Loads once, on the first storefront page; null when the ids cannot be read. */
function ready() {
  config ??= apiRequest<TrackingConfig>('/storefront/tracking')
    .then(({ data }) => {
      if (data) start(data)
      return data ?? null
    })
    .catch(() => null)
  return config
}

const cookie = (name: string) => new RegExp(`(?:^|; )${name}=([^;]+)`).exec(document.cookie)?.[1]

/** The click id, kept from the landing page: the pixel's own cookie may come late or be blocked. */
const landingClickId = new URLSearchParams(window.location.search).get('fbclid')
const landedAt = Date.now()

/** Sent with an order, so the server's Purchase event is matched to this browser. */
export function adIds() {
  return { fbp: cookie('_fbp'), fbc: cookie('_fbc') ?? (landingClickId ? `fb.1.${landedAt}.${landingClickId}` : undefined) }
}

export async function trackPageView() {
  const url = window.location.href
  const settings = await ready()
  // Moved on while the settings loaded: the next page reports itself.
  if (!settings || url !== window.location.href) return
  if (settings.metaPixelId) window.fbq?.('track', 'PageView')
  if (settings.ga4Id) gtag('event', 'page_view', { page_location: url, page_title: document.title })
}

async function track(name: EventName, lines: TrackedLine[], value: number, eventId: string, orderId?: string) {
  if (!lines.length || !isTrackedPath(currentRoutePath())) return
  const url = window.location.href
  const settings = await ready()
  if (!settings) return
  const idOf = (line: TrackedLine) => settings.catalogIds[line.product] ?? line.product

  if (settings.metaPixelId) {
    // Meta accepts a fixed list of fields on this pixel. A product name is not on it and raises a warning.
    window.fbq?.(
      'track',
      name,
      {
        currency: 'EGP',
        value,
        content_type: 'product',
        content_ids: lines.map(idOf),
        contents: lines.map((line) => ({ id: idOf(line), quantity: line.quantity, item_price: line.price })),
        num_items: lines.reduce((sum, line) => sum + line.quantity, 0),
        ...(orderId ? { order_id: orderId } : {}),
      },
      { eventID: eventId },
    )
  }
  if (settings.ga4Id || settings.gtmId) {
    const ecommerce = {
      currency: 'EGP',
      value,
      ...(orderId ? { transaction_id: orderId } : {}),
      items: lines.map((line) => ({ item_id: idOf(line), item_name: line.name, price: line.price, quantity: line.quantity })),
    }
    if (settings.ga4Id) gtag('event', GA_NAMES[name], ecommerce)
    if (settings.gtmId) window.dataLayer?.push({ ecommerce: null }, { event: GA_NAMES[name], ecommerce })
  }
  // The server sends Purchase itself, from the order.
  if (settings.serverEvents && name !== 'Purchase') {
    const sent = lines.map(({ product, quantity, price }) => ({ product, quantity, price }))
    void apiRequest('/storefront/events', {
      method: 'POST',
      body: { name, eventId, url, value, lines: sent, ad: adIds() },
    }).catch(() => undefined)
  }
}

const newId = (name: string) => `${name}.${Date.now()}.${Math.random().toString(36).slice(2, 12)}`

export const trackViewContent = (line: TrackedLine) => void track('ViewContent', [line], line.price, newId('view'))
export const trackAddToCart = (line: TrackedLine) =>
  void track('AddToCart', [line], Math.round(line.price * line.quantity * 100) / 100, newId('cart'))
export const trackInitiateCheckout = (lines: TrackedLine[], value: number) =>
  void track('InitiateCheckout', lines, value, newId('checkout'))

const PURCHASE_WINDOW_MS = 60 * 60_000

/** Once per order, right after it was placed: opening an old order again is not a purchase. */
export function trackPurchase(order: {
  _id: string
  createdAt: string
  totalPrice: number
  items?: Array<{ product: string; name: string; quantity: number; price: number }>
}) {
  if (Date.now() - new Date(order.createdAt).getTime() > PURCHASE_WINDOW_MS) return
  try {
    const sent = JSON.parse(localStorage.getItem(STORAGE_KEYS.trackedOrders) ?? '[]') as string[]
    if (sent.includes(order._id)) return
    localStorage.setItem(STORAGE_KEYS.trackedOrders, JSON.stringify([order._id, ...sent].slice(0, 20)))
  } catch {
    // Storage blocked: the event id still lets Meta drop a repeat.
  }
  void track('Purchase', order.items ?? [], order.totalPrice, `purchase.${order._id}`, order._id)
}
