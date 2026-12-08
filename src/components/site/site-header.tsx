import { Download } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { LanguageSwitcher } from './language-switcher'
import { MobileNav } from './mobile-nav'

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/** Sticky top navbar (§4.1): logo, anchor links, EN/IT switch, Download CV. The only public navigation. */
export async function SiteHeader({
  name,
  cv,
}: {
  name: string
  cv: { href: string; file: string } | null
}) {
  const t = await getTranslations()
  const links = [
    { href: '/#work', label: t('nav.work') },
    { href: '/#experience', label: t('nav.experience') },
    { href: '/#education', label: t('nav.education') },
    { href: '/photography', label: t('nav.photography') },
    { href: '/#contact', label: t('nav.contact') },
  ]
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-4 px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label={t('a11y.home', { name })}>
          <span
            aria-hidden
            className="flex size-7 items-center justify-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground"
          >
            {initialsOf(name)}
          </span>
          <span className="text-sm font-semibold tracking-[-0.01em]">{name}</span>
        </Link>
        <nav aria-label={t('a11y.mainNav')} className="mx-auto hidden md:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="inline-flex h-10 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <LanguageSwitcher label={t('a11y.language')} />
          {cv ? (
            <Button variant="outline" asChild className="hidden h-10 px-3.5 sm:inline-flex">
              <a href={cv.href} download={cv.file}>
                <Download aria-hidden />
                {t('nav.downloadCv')}
              </a>
            </Button>
          ) : null}
          <MobileNav
            links={links}
            label={t('a11y.openMenu')}
            title={t('a11y.mainNav')}
            cv={cv}
            cvLabel={t('nav.downloadCv')}
          />
        </div>
      </div>
    </header>
  )
}
