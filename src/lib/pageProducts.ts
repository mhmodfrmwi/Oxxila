import type { ApiProduct } from '../types/catalog'
import type { ApiPagination } from './api'

interface PageProducts {
  query: string
  data: ApiProduct[]
  pagination: ApiPagination
}

const FRESH_MS = 60_000
const readAt = Date.now()
const embedded: PageProducts | null = (() => {
  try {
    return JSON.parse(document.getElementById('page-products')?.textContent || 'null') as PageProducts | null
  } catch {
    return null
  }
})()

/** The products the server put in the page (services/productList.js), when they answer exactly this question. */
export const pageProducts = (query: string) =>
  embedded && embedded.query === query && Date.now() - readAt < FRESH_MS ? embedded : null
