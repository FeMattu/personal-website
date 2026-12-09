import 'server-only'
import sharp, { type Sharp } from 'sharp'
import { ImageValidationError, validateImageUpload } from '@/lib/photos/validate'
import { getStorage } from '@/lib/storage'
import { IMMUTABLE_CACHE_CONTROL, sha256Hex, uploadKey, type UploadKind } from '@/lib/storage/keys'

/** Error whose message is safe to show in the admin UI. */
export class UploadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UploadError'
  }
}

export interface StoredUpload {
  key: string
  name: string
  size: number
  width?: number
  height?: number
}

const MB = 1024 * 1024
/** Upper bound on decoded pixels (≈100 MP covers every camera) so a crafted file cannot exhaust memory. */
export const MAX_INPUT_PIXELS = 100_000_000
sharp.cache(false)
export const UPLOAD_LIMITS: Record<UploadKind, number> = {
  portrait: 15 * MB,
  og: 10 * MB,
  logo: 5 * MB,
  preview: 15 * MB,
  gallery: 25 * MB,
  cv: 10 * MB,
}

/** How each kind is normalised: every image is re-encoded (strips metadata, bounds the size). */
const RENDER: Record<Exclude<UploadKind, 'cv' | 'logo'>, (img: Sharp) => Sharp> = {
  portrait: (img) =>
    img.resize(1200, 1500, { fit: 'cover', position: 'attention' }).webp({ quality: 82 }),
  og: (img) => img.resize(1200, 630, { fit: 'cover' }).webp({ quality: 82 }),
  preview: (img) => img.resize(1600, 1000, { fit: 'cover', position: 'top' }).webp({ quality: 80 }),
  gallery: (img) => img.resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 80 }),
}

const isSvg = (bytes: Buffer) => {
  const head = bytes.subarray(0, 512).toString('utf8').trimStart().toLowerCase()
  return head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))
}
const isPdf = (bytes: Buffer) => bytes.subarray(0, 5).toString('ascii') === '%PDF-'

async function put(
  kind: UploadKind,
  body: Buffer,
  ext: string,
  contentType: string,
): Promise<string> {
  const key = uploadKey(kind, sha256Hex(body), ext)
  await getStorage().put(key, body, { contentType, cacheControl: IMMUTABLE_CACHE_CONTROL })
  return key
}

/**
 * Validates (magic bytes + size), normalises and stores one admin upload under a content-hashed key.
 * Logos accept SVG and are rasterised to PNG so no SVG (scriptable) is ever served from our origin.
 */
export async function storeUpload(kind: UploadKind, file: File): Promise<StoredUpload> {
  const bytes = Buffer.from(await file.arrayBuffer())
  const name = file.name.slice(0, 200)
  if (bytes.length === 0) throw new UploadError('Il file è vuoto')
  if (bytes.length > UPLOAD_LIMITS[kind]) {
    throw new UploadError(`File troppo grande (max ${Math.round(UPLOAD_LIMITS[kind] / MB)} MB)`)
  }

  if (kind === 'cv') {
    if (!isPdf(bytes)) throw new UploadError('Il CV deve essere un PDF')
    return { key: await put('cv', bytes, 'pdf', 'application/pdf'), name, size: bytes.length }
  }

  if (kind === 'logo') {
    let source: Sharp
    if (isSvg(bytes)) {
      source = sharp(bytes, { density: 300, limitInputPixels: MAX_INPUT_PIXELS })
    } else {
      assertImage(bytes, file.type, UPLOAD_LIMITS.logo)
      source = sharp(bytes, { limitInputPixels: MAX_INPUT_PIXELS }).rotate()
    }
    const out = await source
      .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer({ resolveWithObject: true })
    return {
      key: await put('logo', out.data, 'png', 'image/png'),
      name,
      size: out.data.length,
      width: out.info.width,
      height: out.info.height,
    }
  }

  assertImage(bytes, file.type, UPLOAD_LIMITS[kind])
  const out = await RENDER[kind](
    sharp(bytes, { limitInputPixels: MAX_INPUT_PIXELS }).rotate(),
  ).toBuffer({ resolveWithObject: true })
  return {
    key: await put(kind, out.data, 'webp', 'image/webp'),
    name,
    size: out.data.length,
    width: out.info.width,
    height: out.info.height,
  }
}

/** JPEG, PNG, WebP or AVIF, checked from the bytes (the declared type must agree). */
export function assertImage(bytes: Buffer, declaredType: string, maxBytes: number): void {
  try {
    validateImageUpload({ bytes, declaredType: declaredType || undefined, maxBytes })
  } catch (error) {
    if (error instanceof ImageValidationError) {
      throw new UploadError(
        error.code === 'unsupported'
          ? 'Formato non supportato: usa JPG, PNG, WebP o AVIF'
          : error.code === 'too_large'
            ? 'File troppo grande'
            : error.code === 'mismatch'
              ? 'Il tipo del file non corrisponde al contenuto'
              : 'File non valido',
      )
    }
    throw error
  }
}
