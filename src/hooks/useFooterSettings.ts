// src/hooks/useFooterSettings.ts
import { useEffect, useState } from 'react'
import {
  getInstagramSettings,
  getSocialSettings,
  type ApiInstagramPost,
  type ApiSocialLinks,
} from '../api/settings'

export interface FooterInstagramTile {
  id: string
  src: string
  alt: string
  href: string
}

export interface FooterSocialLink {
  id: keyof ApiSocialLinks
  label: string
  href: string
}

const SOCIAL_LABELS: Record<keyof ApiSocialLinks, string> = {
  facebook: 'Facebook',
  twitter: 'X (Twitter)',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  tiktok: 'TikTok',
}

/** Every saved photo, in order; tiles turned off or without an image are left out. */
export function mapInstagramPosts(
  posts: ApiInstagramPost[],
  defaultProfileUrl: string,
): FooterInstagramTile[] {
  return posts.flatMap((post, index) => {
    const image = post?.image?.trim()
    if (!image || post.enabled === false) return []
    return {
      id: `ig-${index}`,
      src: image,
      alt: post.alt?.trim() || 'Instagram',
      href: post.postUrl?.trim() || defaultProfileUrl,
    }
  })
}

export function mapSocialLinks(social: ApiSocialLinks & { hiddenNetworks?: Array<keyof ApiSocialLinks> }): FooterSocialLink[] {
  return (Object.keys(SOCIAL_LABELS) as Array<keyof ApiSocialLinks>)
    .map((id) => ({
      id,
      label: SOCIAL_LABELS[id],
      href: social[id]?.trim() || '',
    }))
    .filter((link) => Boolean(link.href) && !social.hiddenNetworks?.includes(link.id))
}

export function useFooterSettings() {
  // Empty until the dashboard data arrives: the store has no built-in photos or links.
  const [instagramTiles, setInstagramTiles] = useState<FooterInstagramTile[]>([])
  const [socialLinks, setSocialLinks] = useState<FooterSocialLink[]>([])
  const [loading, setLoading] = useState(true)
  // Shown while loading so nothing flashes; the dashboard switch hides them.
  const [socialEnabled, setSocialEnabled] = useState(true)
  const [instagramEnabled, setInstagramEnabled] = useState(true)

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const [socialResponse, instagramResponse] = await Promise.all([
          getSocialSettings(),
          getInstagramSettings(),
        ])

        if (cancelled) return

        const social = socialResponse.data
        const defaultProfileUrl = social?.instagram?.trim() || 'https://instagram.com'

        setSocialEnabled(social?.enabled !== false)
        setInstagramEnabled(instagramResponse.data.enabled !== false)

        if (social) setSocialLinks(mapSocialLinks(social))
        setInstagramTiles(mapInstagramPosts(instagramResponse.data.posts ?? [], defaultProfileUrl))
      } catch {
        // Nothing to show when the settings can't be loaded.
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  return { instagramTiles, socialLinks, loading, socialEnabled, instagramEnabled }
}
