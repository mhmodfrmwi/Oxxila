// src/pages/AccountPage.tsx
import { AccountLayout } from '../components/account/AccountLayout'
import { AccountSettingsContent } from '../components/account/AccountSettingsContent'

export function AccountPage() {
  return (
    <AccountLayout>
      <AccountSettingsContent />
    </AccountLayout>
  )
}
