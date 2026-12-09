import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { clientIp, createLimiter } from '@/lib/auth/rate-limit'
import { resetStorage } from '@/lib/storage'
import { UploadError, storeUpload } from '@/lib/uploads/images'
import { cameraLabel, ingestPhoto, settingsLabel, titleFromFilename } from '@/lib/uploads/photo'
import { isScreenshotableUrl } from '@/lib/uploads/screenshot'

let dir = ''

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'uploads-test-'))
  process.env.STORAGE_DRIVER = 'local'
  process.env.LOCAL_STORAGE_DIR = dir
  resetStorage()
})
afterAll(() => {
  rmSync(dir, { recursive: true, force: true })
  resetStorage()
})

const png = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 4, background: { r: 30, g: 60, b: 200, alpha: 1 } } })
    .png()
    .toBuffer()
const file = (bytes: Buffer, name: string, type: string) =>
  new File([new Uint8Array(bytes)], name, { type })

describe('photo ingest', () => {
  it('accepts a PNG photo: keeps the original and makes WebP renditions without upscaling', async () => {
    const photo = await ingestPhoto(
      file(await png(1200, 800), 'dial-macro_01.PNG', 'image/png'),
      null,
    )
    expect(photo.key).toMatch(/^originals\/[a-f0-9]{2}\/[a-f0-9]{64}\.png$/)
    expect(photo.width).toBe(1200)
    expect(photo.height).toBe(800)
    expect(photo.variants.map((v) => v.width)).toEqual([480, 960])
    expect(photo.variants.every((v) => v.format === 'webp' && v.key.endsWith('.webp'))).toBe(true)
    expect(photo.title).toBe('dial macro 01')
  })

  it('rejects files that are not images', async () => {
    await expect(
      ingestPhoto(file(Buffer.from('hello'), 'x.png', 'image/png'), null),
    ).rejects.toBeInstanceOf(UploadError)
  })

  it('formats EXIF labels', () => {
    expect(cameraLabel({ cameraMake: 'Canon', cameraModel: 'Canon EOS R6' })).toBe('Canon EOS R6')
    expect(cameraLabel({ cameraMake: 'SONY', cameraModel: 'ILCE-7M3' })).toBe('SONY ILCE-7M3')
    expect(settingsLabel({ aperture: 2.8, exposureTime: 0.005, iso: 100 })).toBe(
      'f/2.8 · 1/200 s · ISO 100',
    )
    expect(settingsLabel({ aperture: null, exposureTime: null, iso: null })).toBeNull()
    expect(titleFromFilename('lake_at-dawn.jpg')).toBe('lake at dawn')
  })
})

describe('admin uploads', () => {
  it('normalises a PNG portrait to a 1200x1500 WebP', async () => {
    const out = await storeUpload('portrait', file(await png(2000, 2000), 'me.png', 'image/png'))
    expect(out.key).toMatch(/^uploads\/portrait\/[a-f0-9]{64}\.webp$/)
    expect([out.width, out.height]).toEqual([1200, 1500])
  })

  it('rasterises SVG logos to PNG', async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>',
    )
    const out = await storeUpload('logo', file(svg, 'logo.svg', 'image/svg+xml'))
    expect(out.key).toMatch(/\.png$/)
  })

  it('accepts only PDF CVs', async () => {
    const pdf = await storeUpload(
      'cv',
      file(Buffer.from('%PDF-1.7\n%%EOF'), 'cv.pdf', 'application/pdf'),
    )
    expect(pdf.key).toMatch(/^uploads\/cv\/[a-f0-9]{64}\.pdf$/)
    await expect(
      storeUpload('cv', file(Buffer.from('nope'), 'cv.pdf', 'application/pdf')),
    ).rejects.toBeInstanceOf(UploadError)
  })
})

describe('guards', () => {
  it('screenshots only public http(s) URLs', () => {
    expect(isScreenshotableUrl('https://ethibit.it')).toBe(true)
    for (const bad of [
      'http://localhost:3000',
      'http://127.0.0.1',
      'http://10.0.0.1',
      'file:///etc/passwd',
      'https://user:pw@x.com',
      'nope',
    ]) {
      expect(isScreenshotableUrl(bad)).toBe(false)
    }
  })

  it('rate limits per key within the window', () => {
    const limiter = createLimiter({ max: 2, windowMs: 1000 })
    expect([limiter.hit('a', 0), limiter.hit('a', 1), limiter.hit('a', 2)]).toEqual([
      true,
      true,
      false,
    ])
    expect(limiter.hit('b', 2)).toBe(true)
    expect(limiter.hit('a', 1500)).toBe(true)
  })

  it('keys the rate limit on the proxy-set address, not on a client-chosen first hop', () => {
    expect(
      clientIp(new Headers({ 'x-real-ip': '203.0.113.7', 'x-forwarded-for': '1.2.3.4' })),
    ).toBe('203.0.113.7')
    expect(clientIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 203.0.113.7' }))).toBe('203.0.113.7')
    expect(clientIp(new Headers())).toBe('unknown')
  })
})
