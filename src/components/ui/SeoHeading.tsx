import { useSeoMeta } from '../../hooks/useSeoMeta'

/** The page's main heading for search engines and screen readers, on pages whose design has none. */
export function SeoHeading({ fallback }: { fallback: string }) {
  return <h1 className="sr-only">{useSeoMeta()?.h1 || fallback}</h1>
}
