import type { Metadata } from 'next'
import { ProjectsTable } from '@/components/admin/pages/projects/projects-table'
import { requireAdmin } from '@/lib/auth/session'
import { listProjects } from '@/lib/db/repositories/content'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Progetti' }

/** A5 · Portfolio progetti: sortable table, featured switches, search and status filter. */
export default async function AdminProjectsPage() {
  await requireAdmin()
  const projects = await listProjects()
  return <ProjectsTable projects={projects} />
}
