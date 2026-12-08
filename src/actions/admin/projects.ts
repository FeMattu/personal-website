'use server'

import { z } from 'zod'
import { adminWrite } from '@/lib/admin/action'
import * as repo from '@/lib/db/repositories/content'
import { captureScreenshot } from '@/lib/uploads/screenshot'
import { idSchema, idsSchema, projectInputSchema, type ProjectInput } from '@/lib/validation/admin'

export async function createProject() {
  return adminWrite(z.undefined(), undefined, repo.createProject, (_d, id) => ({
    entity: 'project',
    entityId: id,
    summary: 'Nuovo progetto creato',
  }))
}

export async function saveProject(id: string, input: ProjectInput) {
  return adminWrite(
    z.object({ id: idSchema, input: projectInputSchema }),
    { id, input },
    ({ id: projectId, input: data }) => repo.updateProject(projectId, data),
    ({ id: projectId, input: data }) => ({
      entity: 'project',
      entityId: projectId,
      summary: `${data.title} · modificato`,
    }),
  )
}

export async function deleteProject(id: string, title: string) {
  return adminWrite(idSchema, id, repo.deleteProject, () => ({
    entity: 'project',
    entityId: id,
    summary: `${title.slice(0, 80)} · eliminato`,
  }))
}

export async function reorderProjects(ids: string[]) {
  return adminWrite(idsSchema, ids, repo.reorderProjects, {
    entity: 'project',
    summary: 'Ordine dei progetti modificato',
  })
}

export async function setProjectFeatured(id: string, featured: boolean) {
  return adminWrite(
    z.object({ id: idSchema, featured: z.boolean() }),
    { id, featured },
    (d) => repo.setProjectFeatured(d.id, d.featured),
    (d) => ({
      entity: 'project',
      entityId: d.id,
      summary: d.featured ? 'Messo in evidenza' : 'Tolto dalla evidenza',
    }),
  )
}

/** Renders the live URL, stores the WebP and sets it as the project preview. Returns the new key. */
export async function refreshScreenshot(id: string, liveUrl: string) {
  return adminWrite(
    z.object({ id: idSchema, liveUrl: z.string().trim().max(500) }),
    { id, liveUrl },
    async (d) => {
      const key = await captureScreenshot(d.liveUrl)
      await repo.setProjectPreview(d.id, key)
      return key
    },
    (d) => ({ entity: 'project', entityId: d.id, summary: 'Screenshot aggiornato' }),
  )
}
