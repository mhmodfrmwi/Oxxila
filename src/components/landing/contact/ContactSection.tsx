// src/components/landing/contact/ContactSection.tsx
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getContactSettings, type ApiContactSettings } from '../../../api/settings'
import callIcon from '../../../assets/landing/home/call.svg'
import locationIcon from '../../../assets/landing/home/location.svg'
import mailIcon from '../../../assets/landing/home/mail.svg'
import { FadeUp } from '../../ui/FadeUp'
import { MaskIcon } from '../../ui/MaskIcon'
import { SectionHeader } from '../SectionHeader'
import type { ContactInfoItem } from '../landingData'
import { ContactForm } from './ContactForm'
import { ContactInfoCard } from './ContactInfoCard'
import { buildContactItems } from './contactItems'
import { WhatsAppIcon } from './WhatsAppIcon'

const labelKeyMap = {
  call: 'home.contact.call',
  email: 'home.contact.emailLabel',
  whatsapp: 'home.contact.whatsapp',
  location: 'home.contact.location',
} as const

interface ContactSectionProps {
  /** Fixed data (dashboard preview): skips the fetch and ignores the show/hide switch. */
  contact?: ApiContactSettings
}

export function ContactSection({ contact }: ContactSectionProps = {}) {
  const { t } = useTranslation()
  const [fetched, setFetched] = useState<{ items: ContactInfoItem[]; enabled: boolean }>(() => ({
    // Nothing until the dashboard data arrives: the store has no built-in contact details.
    items: [],
    enabled: true,
  }))

  useEffect(() => {
    if (contact) return
    let cancelled = false

    void (async () => {
      try {
        const response = await getContactSettings()
        const data = response.data
        if (cancelled || !data) return
        setFetched({ items: buildContactItems(data), enabled: data.enabled !== false })
      } catch {
        // No contact cards when the settings can't be loaded.
      }
    })()

    return () => {
      cancelled = true
    }
  }, [contact])

  const visibleItems = contact ? buildContactItems(contact) : fetched.items
  if (!contact && !fetched.enabled) return null

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="landing-band scroll-mt-24 py-12 sm:py-16 lg:py-20"
    >
      <div className="relative container-content flex flex-col items-center gap-6 lg:gap-8">
        <FadeUp className="w-full">
          <SectionHeader id="contact-heading" title={t('home.contact.title')} align="center" />
        </FadeUp>

        <ContactForm />

        {visibleItems.length > 0 ? (
        <div className="mt-4 grid w-full max-w-md grid-cols-2 gap-x-4 gap-y-5 sm:mt-6 sm:gap-x-8 md:flex md:w-auto md:max-w-none md:flex-wrap md:items-center md:justify-center md:gap-x-12 lg:gap-x-16">
          {visibleItems.map((item, index) => {
            const icon =
              item.id === 'call' ? (
                <MaskIcon src={callIcon} width={24.4} height={24.4} frame={28} />
              ) : item.id === 'email' ? (
                <MaskIcon src={mailIcon} width={25.1} height={21.6} frame={28} />
              ) : item.id === 'whatsapp' ? (
                <WhatsAppIcon size={23} />
              ) : (
                <MaskIcon src={locationIcon} width={20.4} height={25.1} frame={28} />
              )

            return (
              <ContactInfoCard
                key={item.id}
                icon={icon}
                label={t(labelKeyMap[item.id])}
                value={item.value}
                href={item.href}
                external={item.id === 'whatsapp'}
                delay={0.1 + index * 0.08}
              />
            )
          })}
        </div>
        ) : null}
      </div>
    </section>
  )
}
