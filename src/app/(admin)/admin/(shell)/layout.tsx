import type { ReactNode } from 'react'
import { AdminShell } from '@/components/admin/shell/admin-shell'
import { initialsOf } from '@/components/site/site-header'
import { requireAdmin } from '@/lib/auth/session'
import { dashboardCounts, getSiteContent } from '@/lib/db/repositories/content'
import { countChanges } from '@/lib/db/repositories/publication'

export const dynamic = 'force-dynamic'

/** Every page below is admin only (session checked here AND in every action / route handler). */
export default async function AdminShellLayout({ children }: { children: ReactNode }) {
  await requireAdmin()
  const [counts, pendingCount, { content }] = await Promise.all([
    dashboardCounts(),
    countChanges(),
    getSiteContent(),
  ])
  const fullName = content.profile.name
  return (
    <AdminShell
      counts={{ projects: counts.projects, photos: counts.photos }}
      user={{ name: fullName.split(' ')[0] ?? fullName, initials: initialsOf(fullName) || 'A' }}
      pendingCount={pendingCount}
    >
      {children}
    </AdminShell>
  )
}
