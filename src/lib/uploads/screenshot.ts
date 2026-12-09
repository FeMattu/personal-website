import 'server-only'
import sharp from 'sharp'
import { env } from '@/env'
import { getStorage } from '@/lib/storage'
import { IMMUTABLE_CACHE_CONTROL, sha256Hex, uploadKey } from '@/lib/storage/keys'
import { UploadError } from './images'

const MAX_IMAGE_BYTES = 15 * 1024 * 1024

/** Only public http(s) URLs (no credentials, no localhost / private IP literals). */
export function isScreenshotableUrl(raw: string): boolean {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return false
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return false
  const host = url.hostname.toLowerCase()
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal'))
    return false
  if (
    /^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  )
    return false
  if (host.includes(':')) return false // IPv6 literal
  return host.includes('.')
}

/**
 * Renders `liveUrl` at 1440×900 through Microlink (spec §5 A6: screenshot -> 16:10 crop -> storage) and
 * stores a WebP under `uploads/preview/<sha256>.webp`. The page is fetched by Microlink, not by our server.
 */
export async function captureScreenshot(
  liveUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const { SCREENSHOT_PROVIDER, MICROLINK_API_KEY } = env('screenshot')
  if (SCREENSHOT_PROVIDER === 'off') throw new UploadError('Screenshot automatici disattivati')
  if (!isScreenshotableUrl(liveUrl)) throw new UploadError('Inserisci un URL pubblico (https://…)')

  const api = new URL(MICROLINK_API_KEY ? 'https://pro.microlink.io/' : 'https://api.microlink.io/')
  api.searchParams.set('url', liveUrl)
  api.searchParams.set('screenshot', 'true')
  api.searchParams.set('meta', 'false')
  api.searchParams.set('viewport.width', '1440')
  api.searchParams.set('viewport.height', '900')
  api.searchParams.set('waitUntil', 'networkidle2')
  const headers: Record<string, string> = MICROLINK_API_KEY
    ? { 'x-api-key': MICROLINK_API_KEY }
    : {}

  const response = await fetchImpl(api, { headers, signal: AbortSignal.timeout(45_000) })
  if (!response.ok)
    throw new UploadError(`Servizio di screenshot non disponibile (${response.status})`)
  const body = (await response.json()) as { data?: { screenshot?: { url?: unknown } } }
  const shotUrl = body.data?.screenshot?.url
  if (typeof shotUrl !== 'string' || !shotUrl.startsWith('https://')) {
    throw new UploadError('Lo screenshot non è stato generato')
  }

  const shotHost = new URL(shotUrl).hostname
  if (shotHost !== 'microlink.io' && !shotHost.endsWith('.microlink.io')) {
    throw new UploadError('Risposta del servizio di screenshot non valida')
  }
  const image = await fetchImpl(shotUrl, { redirect: 'error', signal: AbortSignal.timeout(30_000) })
  if (!image.ok) throw new UploadError('Impossibile scaricare lo screenshot')
  if (Number(image.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES) {
    throw new UploadError('Screenshot troppo grande')
  }
  const bytes = Buffer.from(await image.arrayBuffer())
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES)
    throw new UploadError('Screenshot non valido')

  const webp = await sharp(bytes)
    .resize(1440, 900, { fit: 'cover', position: 'top' })
    .webp({ quality: 80 })
    .toBuffer()
  const key = uploadKey('preview', sha256Hex(webp), 'webp')
  await getStorage().put(key, webp, {
    contentType: 'image/webp',
    cacheControl: IMMUTABLE_CACHE_CONTROL,
  })
  return key
}
