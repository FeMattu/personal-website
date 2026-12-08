'use server'

import { z } from 'zod'
import { adminWrite } from '@/lib/admin/action'
import * as repo from '@/lib/db/repositories/content'
import {
  entryInputSchema,
  entryKindSchema,
  idSchema,
  idsSchema,
  skillGroupsInputSchema,
  type EntryInput,
  type SkillGroupsInput,
} from '@/lib/validation/admin'

const kindLabel = (kind: string) => (kind === 'EXPERIENCE' ? 'Esperienza' : 'Formazione')

export async function createEntry(kind: 'EXPERIENCE' | 'EDUCATION') {
  return adminWrite(entryKindSchema, kind, repo.createEntry, (k, id) => ({
    entity: 'entry',
    entityId: id,
    summary: `${kindLabel(k)} aggiunta`,
  }))
}

export async function saveEntry(id: string, input: EntryInput) {
  return adminWrite(
    z.object({ id: idSchema, input: entryInputSchema }),
    { id, input },
    ({ id: entryId, input: data }) => repo.updateEntry(entryId, data),
    ({ id: entryId, input: data }) => ({
      entity: 'entry',
      entityId: entryId,
      summary: `${data.org} · voce modificata`,
    }),
  )
}

export async function deleteEntry(id: string, label: string) {
  return adminWrite(idSchema, id, repo.deleteEntry, () => ({
    entity: 'entry',
    entityId: id,
    summary: `${label.slice(0, 80)} · voce eliminata`,
  }))
}

export async function reorderEntries(ids: string[]) {
  return adminWrite(idsSchema, ids, repo.reorderEntries, {
    entity: 'entry',
    summary: 'Ordine delle voci modificato',
  })
}

export async function saveSkills(groups: SkillGroupsInput) {
  return adminWrite(skillGroupsInputSchema, groups, repo.saveSkillGroups, {
    entity: 'skills',
    summary: 'Competenze modificate',
  })
}
