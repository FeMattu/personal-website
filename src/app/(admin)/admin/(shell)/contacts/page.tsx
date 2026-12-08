import type { Metadata } from 'next'
import { ContactsForm } from '@/components/admin/pages/contacts-form'
import { requireAdmin } from '@/lib/auth/session'
import { getSiteContent } from '@/lib/db/repositories/content'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Contatti e social' }

/** A3: public contact details, social profiles and the home "Contact" section. */
export default async function AdminContactsPage() {
  await requireAdmin()
  const { content, updatedAt } = await getSiteContent()
  const { contacts, socials, contactSection } = content
  return (
    <ContactsForm
      key={updatedAt?.toISOString() ?? 'empty'}
      initial={{ contacts, socials, contactSection }}
    />
  )
}
