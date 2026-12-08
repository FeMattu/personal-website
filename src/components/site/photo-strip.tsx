import { ArrowRight } from 'lucide-react'
import { SectionHeading } from '@/components/portfolio/section-heading'
import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'
import type { Photo } from '@/lib/content/schema'
import { tr } from '@/lib/i18n/text'
import { PhotoImage } from './photo-image'

/** 05 Through the lens: deeper band with up to five 3:4 tiles and "Open gallery" (§4.1.8). */
export function PhotoStrip({
  index,
  title,
  intro,
  cta,
  photos,
  locale,
}: {
  index: number
  title: string
  intro: string
  cta: string
  photos: Photo[]
  locale: string
}) {
  return (
    <section aria-labelledby="lens" className="mb-24 border-y bg-surface-deep py-20">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-md">
            <SectionHeading index={index} id="lens" title={title} className="mb-2" />
            {intro ? (
              <p className="text-sm leading-relaxed text-muted-foreground">{intro}</p>
            ) : null}
          </div>
          <Button asChild variant="outline" className="h-10 px-4">
            <Link href="/photography">
              {cta}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {photos.map((p) => (
            <li key={p.id}>
              <Link
                href="/photography"
                className="group relative block aspect-[3/4] overflow-hidden rounded-lg border bg-surface"
              >
                <PhotoImage
                  photo={p}
                  alt={tr(p.alt, locale)}
                  sizes="(min-width: 1024px) 230px, (min-width: 640px) 33vw, 50vw"
                  className="absolute inset-0 size-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
                {p.title ? (
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pt-8 pb-3 text-xs font-medium">
                    {p.title}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
