'use server'

import { z } from 'zod'
import { adminWrite } from '@/lib/admin/action'
import { getSiteContent, saveSitePatch } from '@/lib/db/repositories/content'
import { sitePatchSchema, type SitePatch } from '@/lib/validation/admin'

const AREA = {
  profile: { entity: 'profile', summary: 'Profilo e info modificati' },
  contacts: { entity: 'contacts', summary: 'Contatti e social modificati' },
  photography: { entity: 'photo', summary: 'Testi della galleria modificati' },
} as const
export type SiteArea = keyof typeof AREA

/** Saves the sections of the singleton site content edited by one admin page (draft only). */
export async function saveSite(patch: SitePatch, area: SiteArea) {
  const note = AREA[area] ?? AREA.profile
  return adminWrite(sitePatchSchema, patch, async (data) => void (await saveSitePatch(data)), note)
}

/** Overview switch: shows / hides the availability bar (draft until published). */
export async function setAvailability(enabled: boolean) {
  return adminWrite(
    z.boolean(),
    enabled,
    async (value) => {
      const { content } = await getSiteContent()
      await saveSitePatch({ availability: { ...content.availability, enabled: value } })
    },
    (value) => ({
      entity: 'profile',
      summary: value ? 'Barra disponibilità attivata' : 'Barra disponibilità disattivata',
    }),
  )
}
