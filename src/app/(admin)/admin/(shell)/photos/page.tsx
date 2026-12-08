import type { Metadata } from 'next'
import { PhotoBoard } from '@/components/admin/pages/photos/photo-board'
import { requireAdmin } from '@/lib/auth/session'
import { getSiteContent, listPhotos } from '@/lib/db/repositories/content'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Fotografia' }

/** A7 · Photography: upload, categories, home strip (max 5), ordering and per-photo details. */
export default async function AdminPhotosPage() {
  await requireAdmin()
  const [{ photos, categories }, { content }] = await Promise.all([listPhotos(), getSiteContent()])
  return <PhotoBoard photos={photos} categories={categories} photography={content.photography} />
}
