import { ArrowRight, User } from 'lucide-react'
import Image from 'next/image'
import { getTranslations } from 'next-intl/server'
import { LogoTile } from '@/components/portfolio/logo-tile'
import { PLATFORM_LABELS, SocialIcon } from '@/components/portfolio/social-icon'
import { Tag } from '@/components/portfolio/tag'
import { Button } from '@/components/ui/button'
import type { Social } from '@/lib/content/schema'
import type { EntryView } from '@/lib/content/views'
import { mediaUrl } from '@/lib/media'

/** Hero (§4.1.3): headline badge, display name, bio, CTAs, socials, 4:5 portrait with "Currently" badge. */
export async function Hero({
  name,
  headline,
  bio,
  portraitKey,
  socials,
  current,
}: {
  name: string
  headline: string
  bio: string
  portraitKey: string | null
  socials: Social[]
  current: EntryView | null
}) {
  const t = await getTranslations()
  const words = name.trim().split(/\s+/)
  const last = words.pop() ?? ''
  const first = words.join(' ')

  return (
    <section id="top" className="mx-auto max-w-[1200px] px-6 pt-14 pb-16 md:pt-20 md:pb-20">
      <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-16">
        <div className="min-w-0 flex-1 basis-[440px]">
          {headline ? <Tag variant="brand">{headline}</Tag> : null}
          <h1 className="text-display mt-6">
            {first ? (
              <>
                {first}
                <br />
              </>
            ) : null}
            {last}
            <span className="text-primary">.</span>
          </h1>
          {bio ? <p className="text-lead mt-7 max-w-[560px]">{bio}</p> : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild className="h-11 px-5 text-sm hover:bg-primary-hover">
              <a href="#work">
                {t('hero.seeWork')}
                <ArrowRight aria-hidden />
              </a>
            </Button>
            <Button asChild variant="outline" className="h-11 px-5 text-sm">
              <a href="#contact">{t('hero.getInTouch')}</a>
            </Button>
          </div>
          {socials.length > 0 ? (
            <div className="mt-8 flex flex-wrap items-center gap-1">
              <span className="mr-2 text-xs text-muted-foreground">{t('hero.findMe')}</span>
              <ul className="flex items-center gap-1" aria-label={t('a11y.social')}>
                {socials.map((s) => (
                  <li key={s.id}>
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="size-10 text-muted-foreground hover:text-foreground"
                    >
                      <a
                        href={s.url}
                        aria-label={PLATFORM_LABELS[s.platform]}
                        {...(s.platform === 'email'
                          ? {}
                          : { target: '_blank', rel: 'noopener noreferrer' })}
                      >
                        <SocialIcon platform={s.platform} />
                      </a>
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <div className="relative mx-auto w-full max-w-[340px] md:mx-0">
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl border bg-surface">
            {portraitKey ? (
              <Image
                src={mediaUrl(portraitKey)}
                alt={t('hero.portrait', { name })}
                fill
                priority
                sizes="340px"
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-dim">
                <User className="size-7" aria-hidden />
                <span className="font-mono text-xs">{t('hero.portraitPlaceholder')}</span>
              </div>
            )}
          </div>
          {current ? (
            <div className="absolute bottom-6 -left-3 flex max-w-[calc(100%+12px)] items-center gap-3 rounded-xl border bg-background py-2.5 pr-4 pl-2.5 shadow-2xl shadow-black/60 sm:-left-8">
              <LogoTile logoKey={current.logoKey} monogram={current.monogram} size="sm" />
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">{t('hero.currently')}</p>
                <p className="truncate text-xs font-medium">{current.title}</p>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
