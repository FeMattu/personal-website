import type { Photo } from '@/lib/content/schema'
import { mediaUrl } from '@/lib/media'

/** srcset of the pre-generated WebP renditions (no runtime optimiser needed for gallery photos). */
export function photoSrcSet(photo: Pick<Photo, 'variants'>): string {
  return photo.variants
    .filter((v) => v.format === 'webp')
    .sort((a, b) => a.width - b.width)
    .map((v) => `${mediaUrl(v.key)} ${v.width}w`)
    .join(', ')
}

export function photoSrc(photo: Pick<Photo, 'variants' | 'key'>, target = 960): string {
  const webp = photo.variants.filter((v) => v.format === 'webp').sort((a, b) => a.width - b.width)
  const pick = webp.find((v) => v.width >= target) ?? webp[webp.length - 1]
  return mediaUrl(pick?.key ?? photo.key)
}

/** `<img>` with real intrinsic size (no layout shift), lazy by default, blur placeholder as background. */
export function PhotoImage({
  photo,
  alt,
  sizes,
  className,
  eager = false,
}: {
  photo: Photo
  alt: string
  sizes: string
  className?: string
  eager?: boolean
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- renditions are pre-generated at upload time
    <img
      src={photoSrc(photo)}
      srcSet={photoSrcSet(photo)}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
      style={
        photo.blurDataUrl
          ? { backgroundImage: `url(${photo.blurDataUrl})`, backgroundSize: 'cover' }
          : undefined
      }
    />
  )
}
