'use client'

import type { UploadKind } from '@/lib/storage/keys'

export interface UploadedFile {
  key: string
  name: string
  size: number
  width?: number
  height?: number
}

type Result<T> = { ok: true; data: T } | { ok: false; error: string }

async function post<T>(form: FormData): Promise<Result<T>> {
  try {
    const res = await fetch('/api/admin/upload', { method: 'POST', body: form })
    const body = (await res.json().catch(() => ({}))) as { error?: string } & T
    if (!res.ok)
      return { ok: false, error: body.error ?? `Caricamento non riuscito (${res.status})` }
    return { ok: true, data: body }
  } catch {
    return { ok: false, error: 'Connessione non riuscita. Riprova.' }
  }
}

/** Uploads one admin file (portrait, og, logo, preview, gallery image, CV PDF) and returns its storage key. */
export function uploadFile(kind: UploadKind, file: File): Promise<Result<UploadedFile>> {
  const form = new FormData()
  form.set('kind', kind)
  form.set('file', file)
  return post<UploadedFile>(form)
}

/** Uploads one gallery photo (JPG / PNG / WebP / AVIF): EXIF + renditions + DB row on the server. */
export function uploadPhoto(
  file: File,
  categoryId: string | null,
): Promise<Result<{ photoId: string; duplicate: boolean }>> {
  const form = new FormData()
  form.set('kind', 'photo')
  form.set('file', file)
  if (categoryId) form.set('categoryId', categoryId)
  return post<{ photoId: string; duplicate: boolean }>(form)
}

export const formatBytes = (n: number) =>
  n < 1024
    ? `${n} B`
    : n < 1024 * 1024
      ? `${Math.round(n / 1024)} KB`
      : `${(n / 1024 / 1024).toFixed(1)} MB`
