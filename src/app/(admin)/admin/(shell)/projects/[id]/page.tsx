import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProjectEditor } from '@/components/admin/pages/projects/project-editor'
import { requireAdmin } from '@/lib/auth/session'
import { getProject, listProjects } from '@/lib/db/repositories/content'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Modifica progetto' }

/** A6 · Modifica progetto: one autosaved form for the home card, the index row and the detail page. */
export default async function AdminProjectEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  await requireAdmin()
  const { id } = await params
  const [project, all] = await Promise.all([getProject(id), listProjects()])
  if (!project) notFound()

  const featuredCount = all.filter((p) => p.featured && p.id !== project.id).length
  const categories = [...new Set(all.map((p) => p.category.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'it'),
  )

  return <ProjectEditor project={project} featuredCount={featuredCount} categories={categories} />
}
