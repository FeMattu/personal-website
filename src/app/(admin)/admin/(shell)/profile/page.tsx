import type { Metadata } from 'next'
import { ProfileForm } from '@/components/admin/pages/profile-form'
import { requireAdmin } from '@/lib/auth/session'
import { getSiteContent } from '@/lib/db/repositories/content'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Profilo e info' }

/** A2: portrait, identity, availability bar, key numbers, CV, interests, SEO. */
export default async function AdminProfilePage() {
  await requireAdmin()
  const { content, updatedAt } = await getSiteContent()
  const { profile, availability, stats, interests, cv, seo } = content
  return (
    <ProfileForm
      key={updatedAt?.toISOString() ?? 'empty'}
      initial={{ profile, availability, stats, interests, cv, seo }}
    />
  )
}
