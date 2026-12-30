// src/routes/earlyPages.tsx: the pages shoppers land on. Their code is asked for with the HTML, and main.tsx waits
// for it when the first screen is already drawn, so the page takes over from it with no loading screen in between.
import { lazy, type ComponentType } from 'react'
import { PRODUCTS_PATH, SHOP_PATH } from '../config/routes'
import { currentRoutePath } from '../config/languagePath'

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

/** The code of the page at this address, when it is one of these. */
export async function preloadCurrentPage() {
  const path = currentRoutePath()
  if (path === '/') await landing.preload()
  else if (path.replace(/\/$/, '') === SHOP_PATH) await shop.preload()
  else if (path.startsWith(`${PRODUCTS_PATH}/`)) await productPage.preload()
}
