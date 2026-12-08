import 'server-only'
import { extractExif, formatAperture, formatExposure, type PhotoExif } from '@/lib/photos/exif'
import { processImage } from '@/lib/photos/process'
import { MAX_PHOTO_BYTES, validateImageUpload } from '@/lib/photos/validate'
import type { NewPhoto } from '@/lib/db/repositories/content'
import { getStorage } from '@/lib/storage'
import { IMMUTABLE_CACHE_CONTROL, originalKey } from '@/lib/storage/keys'
import { assertImage } from './images'

/** Gallery renditions: WebP only (spec §5 A7), four widths cover thumbnails to full-screen lightbox. */
export const PHOTO_WIDTHS = [480, 960, 1600, 2400] as const

/** "SONY" + "ILCE-7M3" -> "SONY ILCE-7M3"; "Canon" + "Canon EOS R6" -> "Canon EOS R6". */
export function cameraLabel(exif: Pick<PhotoExif, 'cameraMake' | 'cameraModel'>): string | null {
  const make = exif.cameraMake?.trim() ?? ''
  const model = exif.cameraModel?.trim() ?? ''
  if (!model) return make || null
  if (!make || model.toLowerCase().startsWith(make.toLowerCase())) return model
  return `${make} ${model}`
}

/** "f/2.8 · 1/200 s · ISO 100" (only the parts present). */
export function settingsLabel(
  exif: Pick<PhotoExif, 'aperture' | 'exposureTime' | 'iso'>,
): string | null {
  const parts = [
    exif.aperture ? formatAperture(exif.aperture) : '',
    exif.exposureTime
      ? `${formatExposure(exif.exposureTime)}${exif.exposureTime < 1 ? ' s' : ''}`
      : '',
    exif.iso ? `ISO ${exif.iso}` : '',
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : null
}

/** "dial-macro_01.PNG" -> "dial macro 01". */
export const titleFromFilename = (name: string) =>
  name
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim()
    .slice(0, 120)

/**
 * Validates a gallery photo (JPEG / PNG / WebP / AVIF, up to 40 MB), reads EXIF (never GPS), stores the
 * untouched original plus WebP renditions under content-hashed keys and returns the row to insert.
 */
export async function ingestPhoto(file: File, categoryId: string | null): Promise<NewPhoto> {
  const buffer = Buffer.from(await file.arrayBuffer())
  assertImage(buffer, file.type, MAX_PHOTO_BYTES)
  const { ext, mime } = validateImageUpload({ bytes: buffer, maxBytes: MAX_PHOTO_BYTES })
  const [exif, processed] = await Promise.all([
    extractExif(buffer),
    processImage(buffer, { widths: PHOTO_WIDTHS, formats: ['webp'] }),
  ])

  const storage = getStorage()
  const key = originalKey(processed.contentHash, ext)
  await storage.put(key, buffer, { contentType: mime, cacheControl: IMMUTABLE_CACHE_CONTROL })
  for (const v of processed.variants) {
    await storage.put(v.key, v.body, {
      contentType: 'image/webp',
      cacheControl: IMMUTABLE_CACHE_CONTROL,
    })
  }

  return {
    key,
    contentHash: processed.contentHash,
    variants: processed.variants.map((v) => ({
      width: v.width,
      height: v.height,
      format: v.format,
      key: v.key,
    })),
    width: processed.width,
    height: processed.height,
    blurDataUrl: processed.blurDataUrl,
    title: titleFromFilename(file.name),
    categoryId,
    camera: cameraLabel(exif),
    lens: exif.lensModel,
    settings: settingsLabel(exif),
  }
}
