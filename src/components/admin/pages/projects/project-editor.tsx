'use client'

import { useCallback, useState } from 'react'
import { saveProject } from '@/actions/admin/projects'
import { AdminPageTitle } from '@/components/admin/form/admin-card'
import { EditLocaleProvider, EditLocaleTabs } from '@/components/admin/form/fields'
import { useAutosave } from '@/components/admin/shell/autosave'
import { DraftHeader } from '@/components/admin/shell/page-header'
import type { Project } from '@/lib/content/schema'
import type { ProjectInput } from '@/lib/validation/admin'
import { BasicInfoCard, TechSheetCard } from './project-details-cards'
import { GalleryCard, SitePreviewCard } from './project-media-cards'
import { PublicationCard, HomeCardPreview } from './project-sidebar'
import { SectionsCard } from './project-sections-card'

/** Partial update of the editor state; the function form reads the latest state (async uploads). */
export type ProjectUpdate = (
  patch: Partial<ProjectInput> | ((prev: ProjectInput) => Partial<ProjectInput>),
) => void

/** Props shared by every card of the editor. */
export interface ProjectCardProps {
  input: ProjectInput
  update: ProjectUpdate
  errors: Record<string, string>
}

function toInput(project: Project): ProjectInput {
  const { id: _id, position: _position, updatedAt: _updatedAt, ...input } = project
  return input
}

/** A6: edits one project; every change is autosaved as a draft (published with «Pubblica»). */
export function ProjectEditor({
  project,
  featuredCount,
  categories,
}: {
  project: Project
  /** Featured projects other than this one. */
  featuredCount: number
  categories: string[]
}) {
  const [input, setInput] = useState<ProjectInput>(() => toInput(project))
  const update = useCallback<ProjectUpdate>(
    (patch) =>
      setInput((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) })),
    [],
  )
  const autosave = useAutosave(input, (value) => saveProject(project.id, value))
  const card = { input, update, errors: autosave.errors }

  return (
    <EditLocaleProvider>
      <DraftHeader
        crumbs={[
          { label: 'Admin', href: '/admin' },
          { label: 'Progetti', href: '/admin/projects' },
          { label: input.title.trim() || 'Senza titolo' },
        ]}
        autosave={autosave}
        preview={`/projects/${input.slug}`}
      />
      <main className="mx-auto max-w-[1120px] p-4 sm:p-7">
        <AdminPageTitle
          title="Modifica progetto"
          description="Card in home, riga nell'indice e pagina di dettaglio si aggiornano insieme."
          right={<EditLocaleTabs />}
        />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-6">
            <BasicInfoCard {...card} categories={categories} />
            <TechSheetCard {...card} />
            <SitePreviewCard {...card} projectId={project.id} flush={autosave.flush} />
            <SectionsCard {...card} />
            <GalleryCard {...card} />
          </div>
          <aside aria-label="Pubblicazione e anteprima" className="space-y-4 lg:sticky lg:top-20">
            <PublicationCard {...card} projectId={project.id} featuredCount={featuredCount} />
            <HomeCardPreview input={input} />
          </aside>
        </div>
      </main>
    </EditLocaleProvider>
  )
}
