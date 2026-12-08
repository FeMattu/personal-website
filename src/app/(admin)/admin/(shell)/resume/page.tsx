import type { Metadata } from 'next'
import { parseTab } from '@/components/admin/pages/resume/entry-model'
import { ResumeBoard } from '@/components/admin/pages/resume/resume-board'
import { requireAdmin } from '@/lib/auth/session'
import { listEntries, listProjects, listSkillGroups } from '@/lib/db/repositories/content'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Esperienze e formazione' }

type SearchParams = Promise<Record<string, string | string[] | undefined>>

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/** /admin/resume (A4): experience, education and skill groups. `?tab=` and `?id=` deep-link an entry. */
export default async function ResumePage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin()
  const [params, entries, skillGroups, projects] = await Promise.all([
    searchParams,
    listEntries(),
    listSkillGroups(),
    listProjects(),
  ])
  return (
    <ResumeBoard
      entries={entries}
      skillGroups={skillGroups}
      projects={projects.map((p) => ({ id: p.id, title: p.title }))}
      initialTab={parseTab(first(params.tab))}
      initialId={first(params.id) ?? null}
    />
  )
}
