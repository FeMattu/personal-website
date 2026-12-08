'use client'

import { Star } from 'lucide-react'
import { DragHandle, type HandleProps } from '@/components/admin/form/sortable-list'
import { photoSrc } from '@/components/site/photo-image'
import { Tag } from '@/components/portfolio/tag'
import { Checkbox } from '@/components/ui/checkbox'
import { LIMITS, type Photo } from '@/lib/content/schema'
import { cn } from '@/lib/utils'

/** Square grid tile: selection checkbox, "In home" star toggle, title + category; the image opens the details. */
export function PhotoTile({
  photo,
  categoryName,
  active,
  selected,
  homeFull,
  handle,
  dragging,
  onActivate,
  onSelect,
  onToggleHome,
}: {
  photo: Photo
  categoryName: string | null
  active: boolean
  selected: boolean
  /** The home strip already has the maximum number of photos (and this one is not among them). */
  homeFull: boolean
  /** Drag handle props, or null when reordering is off (category tabs). */
  handle: HandleProps | null
  dragging: boolean
  onActivate: () => void
  onSelect: (selected: boolean) => void
  onToggleHome: () => void
}) {
  const title = photo.title.trim() || 'Senza titolo'
  const altMissing = photo.alt.en.trim() === ''
  const starTitle = homeFull
    ? `In home ci sono già ${LIMITS.homePhotos} foto: togline una per aggiungere questa`
    : photo.showOnHome
      ? 'Togli dalla home'
      : 'Mostra nella striscia in home'

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border bg-card transition-shadow',
        selected && 'border-ring',
        active && 'ring-2 ring-ring',
        dragging && 'shadow-lg',
      )}
    >
      <div className="relative aspect-square bg-muted">
        <button
          type="button"
          onClick={onActivate}
          aria-label={`Mostra i dettagli di ${title}`}
          aria-current={active ? 'true' : undefined}
          className="absolute inset-0 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- renditions are pre-generated at upload time */}
          <img
            src={photoSrc(photo, 480)}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
            style={
              photo.blurDataUrl
                ? { backgroundImage: `url(${photo.blurDataUrl})`, backgroundSize: 'cover' }
                : undefined
            }
          />
        </button>
        <div className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-md bg-background/80 backdrop-blur-sm">
          <Checkbox
            checked={selected}
            onCheckedChange={(checked) => onSelect(checked === true)}
            aria-label={`Seleziona ${title}`}
          />
        </div>
        <button
          type="button"
          aria-label={`In home: ${title}`}
          aria-pressed={photo.showOnHome}
          aria-disabled={homeFull || undefined}
          title={starTitle}
          onClick={onToggleHome}
          className="absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-md bg-background/80 backdrop-blur-sm outline-none hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
        >
          <Star
            aria-hidden
            className={cn(
              'size-4',
              photo.showOnHome ? 'fill-warning text-warning' : 'text-muted-foreground',
            )}
          />
        </button>
      </div>
      <div className="flex items-center gap-2 border-t px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {categoryName ?? 'Nessuna categoria'}
          </p>
        </div>
        {altMissing ? (
          <Tag variant="warning" title="Manca il testo alternativo: la foto non compare sul sito">
            Senza alt
          </Tag>
        ) : null}
        {handle ? <DragHandle handle={handle} label={title} className="-mr-1.5" /> : null}
      </div>
    </div>
  )
}
