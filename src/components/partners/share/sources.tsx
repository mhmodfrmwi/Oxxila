// The places a partner shares their link: name, brand colour and glyph. «جالك منين» draws the same ones.
import { Link2, QrCode } from 'lucide-react'
import type { ReactNode } from 'react'
import { FacebookIcon, InstagramIcon, TikTokIcon } from '../account/parts'
import { TelegramIcon, WhatsAppIcon } from '../brandIcons'
import { cn } from '../../../lib/cn'

const GLYPH: Record<string, (size: number) => ReactNode> = {
  wa: (size) => <WhatsAppIcon size={size} />,
  ig: (size) => <InstagramIcon size={size} />,
  fb: (size) => <FacebookIcon size={size} />,
  tt: (size) => <TikTokIcon size={size} />,
  tg: (size) => <TelegramIcon size={size} />,
  qr: (size) => <QrCode size={size} strokeWidth={1.9} aria-hidden />,
}

export function SourceIcon({ via, size = 34 }: { via: string; size?: number }) {
  const glyph = Math.round(size * 0.54)
  return (
    <span className={cn('ps-ic', via)} style={{ width: size, height: size }} aria-hidden>
      {GLYPH[via]?.(glyph) ?? <Link2 size={glyph} strokeWidth={1.9} aria-hidden />}
    </span>
  )
}
