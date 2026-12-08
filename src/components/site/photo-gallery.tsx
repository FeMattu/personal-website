'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { Tag } from '@/components/portfolio/tag'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Photo } from '@/lib/content/schema'
import { PhotoImage } from './photo-image'

export interface GalleryPhoto {
  photo: Photo
  alt: string
  category: string | null
  categoryId: string | null
  exif: string
}

/**
 * Masonry gallery (CSS columns ≈270px, gap 12px) with category tabs and a keyboard lightbox
 * (←/→ navigate, Esc closes, focus returns to the tile: Radix Dialog).
 */
export function PhotoGallery({
  photos,
  categories,
  labels,
}: {
  photos: GalleryPhoto[]
  categories: { id: string; name: string }[]
  labels: {
    all: string
    filter: string
    empty: string
    counter: string
    previous: string
    next: string
    open: string
    close: string
  }
}) {
  const ALL = '__all'
  const [filter, setFilter] = useState(ALL)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const visible = filter === ALL ? photos : photos.filter((p) => p.categoryId === filter)
  const current = openIndex === null ? undefined : visible[openIndex]

  const step = (delta: number) =>
    setOpenIndex((i) =>
      i === null || visible.length === 0 ? i : (i + delta + visible.length) % visible.length,
    )

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') step(1)
    if (event.key === 'ArrowLeft') step(-1)
  }

  return (
    <Tabs
      value={filter}
      onValueChange={(v) => (setFilter(v), setOpenIndex(null))}
      className="flex-col gap-8"
    >
      {categories.length > 1 ? (
        <TabsList
          aria-label={labels.filter}
          className="h-10 self-start group-data-horizontal/tabs:h-10 md:self-end"
        >
          <TabsTrigger value={ALL} className="px-3.5">
            {labels.all}
          </TabsTrigger>
          {categories.map((c) => (
            <TabsTrigger key={c.id} value={c.id} className="px-3.5">
              {c.name}
            </TabsTrigger>
          ))}
        </TabsList>
      ) : null}

      <TabsContent value={filter}>
        {visible.length === 0 ? (
          <p className="text-muted-foreground">{labels.empty}</p>
        ) : (
          <ul className="columns-[270px] gap-3">
            {visible.map((g, i) => (
              <li key={g.photo.id} className="mb-4 break-inside-avoid">
                <button
                  type="button"
                  onClick={() => setOpenIndex(i)}
                  aria-label={labels.open.replace('{title}', g.photo.title || g.alt)}
                  className="block w-full overflow-hidden rounded-lg border bg-surface transition-colors hover:border-border-strong"
                >
                  <PhotoImage
                    photo={g.photo}
                    alt={g.alt}
                    sizes="(min-width: 1200px) 290px, (min-width: 640px) 45vw, 100vw"
                    className="h-auto w-full"
                    eager={i < 4}
                  />
                </button>
                <div className="mt-2 flex items-center justify-between gap-3 px-0.5">
                  <p className="truncate text-sm font-medium">{g.photo.title}</p>
                  {g.category ? <Tag>{g.category}</Tag> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <Dialog open={!!current} onOpenChange={(open) => !open && setOpenIndex(null)}>
        <DialogContent
          onKeyDown={onKeyDown}
          className="flex h-dvh max-h-none w-screen max-w-none flex-col gap-0 rounded-none border-0 bg-transparent p-0 ring-0 sm:max-w-none"
        >
          {current && openIndex !== null ? (
            <>
              <div className="flex h-14 items-center px-5 pr-14 font-mono text-xs text-muted-foreground">
                {labels.counter
                  .replace('{current}', String(openIndex + 1))
                  .replace('{total}', String(visible.length))}
              </div>
              <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20">
                <PhotoImage
                  photo={current.photo}
                  alt={current.alt}
                  sizes="100vw"
                  eager
                  className="max-h-full w-auto max-w-full rounded-lg object-contain"
                />
                {visible.length > 1 ? (
                  <>
                    <Button
                      variant="outline"
                      size="icon"
                      className="absolute left-3 size-10 rounded-full bg-background/80"
                      onClick={() => step(-1)}
                      aria-label={labels.previous}
                    >
                      <ChevronLeft aria-hidden />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="absolute right-3 size-10 rounded-full bg-background/80"
                      onClick={() => step(1)}
                      aria-label={labels.next}
                    >
                      <ChevronRight aria-hidden />
                    </Button>
                  </>
                ) : null}
              </div>
              <div className="px-5 py-4 text-center">
                <DialogTitle className="text-sm font-medium">
                  {current.photo.title || current.alt}
                </DialogTitle>
                <DialogDescription className="mt-1 font-mono text-xs text-muted-foreground">
                  {current.exif || current.category || ''}
                </DialogDescription>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </Tabs>
  )
}
