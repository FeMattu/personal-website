'use server'

import { z } from 'zod'
import { adminWrite } from '@/lib/admin/action'
import * as repo from '@/lib/db/repositories/content'
import {
  categoriesInputSchema,
  idSchema,
  idsSchema,
  photoUpdateSchema,
  type CategoriesInput,
  type PhotoUpdate,
} from '@/lib/validation/admin'

/**
 * Photo writes. Deleted rows keep their files until the next publish: the live site may still show them
 * (files no longer referenced are removed by "Publish" / "Revert").
 */

export async function updatePhoto(id: string, input: PhotoUpdate) {
  return adminWrite(
    z.object({ id: idSchema, input: photoUpdateSchema }),
    { id, input },
    (d) => repo.updatePhoto(d.id, d.input),
    (d) => ({
      entity: 'photo',
      entityId: d.id,
      summary: `${d.input.title || 'Foto'} · dettagli modificati`,
    }),
  )
}

export async function setPhotoOnHome(id: string, showOnHome: boolean) {
  return adminWrite(
    z.object({ id: idSchema, showOnHome: z.boolean() }),
    { id, showOnHome },
    (d) => repo.setPhotoOnHome(d.id, d.showOnHome),
    (d) => ({
      entity: 'photo',
      entityId: d.id,
      summary: d.showOnHome ? 'Foto aggiunta alla home' : 'Foto tolta dalla home',
    }),
  )
}

export async function reorderPhotos(ids: string[]) {
  return adminWrite(idsSchema, ids, repo.reorderPhotos, {
    entity: 'photo',
    summary: 'Ordine delle foto modificato',
  })
}

export async function movePhotos(ids: string[], categoryId: string | null) {
  return adminWrite(
    z.object({ ids: idsSchema.min(1), categoryId: idSchema.nullable() }),
    { ids, categoryId },
    (d) => repo.movePhotos(d.ids, d.categoryId),
    (d) => ({ entity: 'photo', summary: `${d.ids.length} foto spostate di categoria` }),
  )
}

export async function deletePhotos(ids: string[]) {
  return adminWrite(
    idsSchema.min(1),
    ids,
    async (list) => void (await repo.deletePhotos(list)),
    (list) => ({ entity: 'photo', summary: `${list.length} foto eliminate` }),
  )
}

export async function saveCategories(categories: CategoriesInput) {
  return adminWrite(categoriesInputSchema, categories, repo.saveCategories, {
    entity: 'category',
    summary: 'Categorie foto modificate',
  })
}
