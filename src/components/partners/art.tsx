// Small pictures for the partner pages. They take the colour of the tone they sit in (currentColor), so they work in light and dark.
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type ArtName = 'day' | 'week' | 'month' | 'range' | 'wallet' | 'bag' | 'levels' | 'campaign' | 'box' | 'reel' | 'bell' | 'spark'

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const spark = (x: number, y: number, s = 5) => <path d={`M${x} ${y - s}q${s * 0.2} ${s * 0.8} ${s} ${s}q-${s * 0.8} ${s * 0.2} -${s} ${s}q-${s * 0.2} -${s * 0.8} -${s} -${s}q${s * 0.8} -${s * 0.2} ${s} -${s}z`} fill="currentColor" opacity={0.75} />

const ART: Record<ArtName, ReactNode> = {
  day: (
    <>
      <g {...line} opacity={0.55}><path d="M48 12v7M22 23l5 5M74 23l-5 5M12 49h7M77 49h7" /></g>
      <circle cx="48" cy="48" r="18" fill="currentColor" opacity={0.55} />
      <path d="M27 79a12 12 0 0 1 1-24 17 17 0 0 1 32-3 14 14 0 0 1 10 27z" fill="var(--pp-card)" />
      <path d="M27 79a12 12 0 0 1 1-24 17 17 0 0 1 32-3 14 14 0 0 1 10 27z" fill="currentColor" opacity={0.3} />
    </>
  ),
  week: (
    <>
      <rect x="16" y="22" width="64" height="56" rx="13" fill="currentColor" opacity={0.2} />
      <path d="M16 40v-5a13 13 0 0 1 13-13h38a13 13 0 0 1 13 13v5z" fill="currentColor" opacity={0.55} />
      <g {...line} strokeWidth={4}><path d="M32 16v11M64 16v11" /></g>
      <g fill="currentColor" opacity={0.45}><circle cx="30" cy="52" r="4" /><circle cx="42" cy="52" r="4" /><circle cx="30" cy="66" r="4" /></g>
      <circle cx="60" cy="60" r="12" fill="currentColor" />
      <path d="m54.5 60.5 4 4 7-8" fill="none" stroke="var(--pp-card)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  month: (
    <>
      <g {...line} strokeWidth={4} opacity={0.4}><path d="M30 28H17c0 14 6 21 16 22M66 28h13c0 14-6 21-16 22" /></g>
      <path d="M29 18h38v22c0 13-8 21-19 21s-19-8-19-21z" fill="currentColor" opacity={0.6} />
      <path d="M44 60h8v10h-8z" fill="currentColor" opacity={0.45} />
      <rect x="32" y="69" width="32" height="10" rx="4" fill="currentColor" opacity={0.85} />
      <path d="m48 27 3.4 6.9 7.6 1.1-5.5 5.3 1.3 7.6-6.8-3.6-6.8 3.6 1.3-7.6-5.5-5.3 7.6-1.100z" fill="var(--pp-card)" />
    </>
  ),
  range: (
    <>
      <path d="M25 16v64" {...line} strokeWidth={5} opacity={0.6} />
      <path d="M27 20c14-8 24 8 46 0v32c-22 8-32-8-46 0z" fill="currentColor" opacity={0.5} />
      {spark(50, 36, 9)}
      {spark(78, 70)}
    </>
  ),
  wallet: (
    <>
      <path d="M24 30 62 16a6 6 0 0 1 8 5v12z" fill="currentColor" opacity={0.35} />
      <rect x="14" y="30" width="68" height="48" rx="13" fill="currentColor" opacity={0.6} />
      <path d="M60 46h22v16H60a8 8 0 0 1 0-16z" fill="var(--pp-card)" />
      <circle cx="62" cy="54" r="3.5" fill="currentColor" />
      {spark(80, 20, 6)}
    </>
  ),
  bag: (
    <>
      <path d="M20 34h56l-4 39a8 8 0 0 1-8 7H32a8 8 0 0 1-8-7z" fill="currentColor" opacity={0.5} />
      <path d="M35 42V29a13 13 0 0 1 26 0v13" {...line} strokeWidth={4} />
      <path d="M37 58a12 12 0 0 0 22 0" fill="none" stroke="var(--pp-card)" strokeWidth={4} strokeLinecap="round" />
      {spark(80, 22, 6)}
    </>
  ),
  levels: (
    <>
      <rect x="12" y="60" width="18" height="20" rx="5" fill="currentColor" opacity={0.25} />
      <rect x="33" y="48" width="18" height="32" rx="5" fill="currentColor" opacity={0.42} />
      <rect x="54" y="34" width="18" height="46" rx="5" fill="currentColor" opacity={0.7} />
      <path d="M63 28V10" {...line} /><path d="M63 10h15l-4 5 4 5H63z" fill="currentColor" />
    </>
  ),
  campaign: (
    <>
      <path d="M20 40h14l30-17v48L34 56H20a6 6 0 0 1-6-6v-4a6 6 0 0 1 6-6z" fill="currentColor" opacity={0.55} />
      <path d="M26 57h13l4 18a5 5 0 0 1-5 6h-4a5 5 0 0 1-5-4z" fill="currentColor" opacity={0.85} />
      <g {...line} strokeWidth={4} opacity={0.6}><path d="M73 47h11M71 34l8-6M71 60l8 6" /></g>
    </>
  ),
  box: (
    <>
      <path d="m48 14 32 15v36L48 82 16 65V29z" fill="currentColor" opacity={0.28} />
      <path d="m48 14 32 15-32 16-32-16z" fill="currentColor" opacity={0.6} />
      <path d="M48 45v37l32-17V29z" fill="currentColor" opacity={0.28} />
      <path d="m32 21.5 32 15.500v12" fill="none" stroke="var(--pp-card)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  reel: (
    <>
      <rect x="27" y="12" width="42" height="72" rx="12" fill="currentColor" opacity={0.3} />
      <rect x="33" y="20" width="30" height="56" rx="7" fill="currentColor" opacity={0.45} />
      <path d="M43 39v18l15-9z" fill="var(--pp-card)" />
      {spark(80, 26, 7)}{spark(16, 64)}
    </>
  ),
  bell: (
    <>
      <path d="M48 16a21 21 0 0 1 21 21v15l7 11a3 3 0 0 1-2 5H22a3 3 0 0 1-2-5l7-11V37a21 21 0 0 1 21-21z" fill="currentColor" opacity={0.5} />
      <path d="M39 73a9 9 0 0 0 18 0z" fill="currentColor" />
      {spark(76, 22, 7)}
    </>
  ),
  spark: <>{spark(44, 50, 26)}{spark(74, 24, 10)}{spark(74, 74, 7)}</>,
}

export function Art({ name, size = 72, className }: { name: ArtName; size?: number; className?: string }) {
  return <svg viewBox="0 0 96 96" width={size} height={size} aria-hidden className={cn('flex-none text-[var(--t,var(--pp-link))]', className)}>{ART[name]}</svg>
}
