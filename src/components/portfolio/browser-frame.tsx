import { ImageIcon } from 'lucide-react'
import Image from 'next/image'
import type { ReactNode } from 'react'
import { mediaUrl } from '@/lib/media'
import { cn } from '@/lib/utils'

/**
 * Fake browser window (§3.4): three dots, mono URL bar, 16:9 (or 4:3) screenshot.
 * The outer `bg-surface` container pads 12px on top and sides.
 */
export function BrowserFrame({
  url,
  imageKey,
  alt,
  placeholder,
  ratio = '16/9',
  sizes = '(min-width: 1024px) 560px, 100vw',
  priority = false,
  action,
  className,
}: {
  url: string
  imageKey: string | null
  alt: string
  placeholder: string
  ratio?: '16/9' | '4/3'
  sizes?: string
  priority?: boolean
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('bg-surface px-3 pt-3', className)}>
      <div className="overflow-hidden rounded-t-[10px] border border-b-0 bg-background">
        <div className="flex h-9 items-center gap-3 border-b px-3">
          <span aria-hidden className="flex gap-1.5">
            <span className="size-2 rounded-full bg-border-strong" />
            <span className="size-2 rounded-full bg-border-strong" />
            <span className="size-2 rounded-full bg-border-strong" />
          </span>
          <span className="flex h-6 min-w-0 flex-1 items-center justify-center truncate rounded-md bg-surface px-3 font-mono text-xs text-muted-foreground">
            {url}
          </span>
          {action}
        </div>
        <div className="relative w-full" style={{ aspectRatio: ratio }}>
          {imageKey ? (
            <Image
              src={mediaUrl(imageKey)}
              alt={alt}
              fill
              sizes={sizes}
              priority={priority}
              className="object-cover object-top"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-dim">
              <ImageIcon className="size-6" aria-hidden />
              <span className="px-4 text-center font-mono text-xs">{placeholder}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
