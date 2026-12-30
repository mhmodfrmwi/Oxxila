// src/routes/earlyPages.tsx: the pages shoppers land on. Their code is asked for with the HTML, and main.tsx waits
// for it when the first screen is already drawn, so the page takes over from it with no loading screen in between.
import { lazy, type ComponentType } from 'react'
import { CART_PATH, CATEGORIES_PATH, PAYMENT_PATH, PRODUCTS_PATH, SHOP_PATH } from '../config/routes'
import { currentRoutePath } from '../config/languagePath'
import { prepareCheckout } from '../lib/checkoutStart'
import { earlyCartReady } from '../lib/earlyCart'

function earlyPage(load: () => Promise<ComponentType>) {
  let Ready: ComponentType | null = null
  const preload = () => load().then((page) => (Ready = page))
  const Later = lazy(() => preload().then((page) => ({ default: page })))
  const Page = () => (Ready ? <Ready /> : <Later />)
  return { Page, preload }
}

export const landing = earlyPage(() => import('../pages/LandingPage').then((module) => module.LandingPage))
export const productPage = earlyPage(() => import('../pages/ProductPage').then((module) => module.ProductPage))
export const shop = earlyPage(() => import('../pages/ShopPage').then((module) => module.ShopPage))
export const categoriesPage = earlyPage(() => import('../pages/CategoriesPage').then((module) => module.CategoriesPage))
export const cartPage = earlyPage(() => import('../pages/CartPage').then((module) => module.CartPage))
export const paymentPage = earlyPage(() => import('../pages/PaymentPage').then((module) => module.PaymentPage))

/** The code of the page at this address, when it is one of these. */
export async function preloadCurrentPage() {
  const path = currentRoutePath().replace(/(.)\/$/, '$1')
  if (path === '/') await landing.preload()
  else if (path === SHOP_PATH) await shop.preload()
  else if (path === CATEGORIES_PATH) await categoriesPage.preload()
  else if (path === CART_PATH) await Promise.all([cartPage.preload(), earlyCartReady()])
  else if (path === PAYMENT_PATH) await Promise.all([paymentPage.preload(), earlyCartReady(), prepareCheckout()])
  else if (path.startsWith(`${PRODUCTS_PATH}/`)) await productPage.preload()
}
