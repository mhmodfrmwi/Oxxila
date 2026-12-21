import type { ReactNode } from 'react'
import { Footer } from '../landing/footer/Footer'
import { Layout } from '../layout/Layout'
import { Photo } from './ui'
import './ui'

/** A partner page inside the store: its header and footer, our content. */
export function StorePage({ children }: { children: ReactNode }) {
  return (
    <Layout>
      <div className="pp store -my-4 sm:-my-5 lg:-my-6">{children}</div>
      <Footer />
    </Layout>
  )
}

/** White panel next to a tall photo. On the phone the photo goes on top. */
export function PhotoSplit({ photo, position, art, children, tallPhone = false }: {
  photo: Parameters<typeof Photo>[0]['name']
  position?: string
  /** Sits on the photo, desktop only. */
  art?: ReactNode
  children: ReactNode
  /** Long content (the form): no photo on the phone. */
  tallPhone?: boolean
}) {
  return (
    <div className="pp-wrap flex flex-col-reverse gap-5 pt-4 pb-12 lg:flex-row lg:gap-7 lg:pt-8 lg:pb-20">
      <section className="pp-card flex flex-col justify-center lg:flex-[1.25] lg:!rounded-[var(--pp-r3,20px)] lg:!px-14 lg:!py-[52px]">{children}</section>
      <Photo name={photo} position={position} className={tallPhone ? 'hidden lg:block lg:flex-1 lg:!rounded-[var(--pp-r3,20px)]' : 'h-[230px] lg:h-auto lg:min-h-[600px] lg:flex-1 lg:!rounded-[var(--pp-r3,20px)]'}>
        {art ? <div className="absolute inset-x-9 bottom-9 hidden lg:block">{art}</div> : null}
      </Photo>
    </div>
  )
}
