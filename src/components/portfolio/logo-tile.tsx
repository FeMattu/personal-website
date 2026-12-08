import Image from 'next/image'
import { mediaUrl } from '@/lib/media'
import { cn } from '@/lib/utils'

const SIZES = { sm: 36, md: 44, lg: 52 } as const

/**
 * Square organisation logo (§3.4): light tile with the uploaded logo, or the bold monogram.
 * Decorative: the organisation name is always written next to it.
 */
export function LogoTile({
  logoKey,
  monogram,
  size = 'md',
  className,
}: {
  logoKey: string | null
  monogram: string
  size?: keyof typeof SIZES
  className?: string
}) {
  const px = SIZES[size]
  const fontSize = monogram.length >= 5 ? px * 0.22 : monogram.length >= 3 ? px * 0.26 : px * 0.32
  return (
    <span
      aria-hidden
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-foreground font-bold tracking-tight text-background',
        size === 'lg' ? 'rounded-xl' : 'rounded-lg',
        className,
      )}
      style={{ width: px, height: px, fontSize }}
    >
      {logoKey ? (
        <Image
          src={mediaUrl(logoKey)}
          alt=""
          fill
          sizes={`${px}px`}
          className="object-contain p-1.5"
        />
      ) : (
        monogram
      )}
    </span>
  )
}
