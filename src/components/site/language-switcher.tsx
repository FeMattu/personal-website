'use client'

import { useLocale } from 'next-intl'
import { locales, localeNames } from '@/i18n/config'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

/** EN / IT segmented switch (same page in the other language). */
export function LanguageSwitcher({ label }: { label: string }) {
  const locale = useLocale()
  const pathname = usePathname()
  return (
    <div role="group" aria-label={label} className="flex h-10 items-center rounded-lg bg-muted p-1">
      {locales.map((l) => {
        const active = l === locale
        return (
          <Link
            key={l}
            href={pathname}
            locale={l}
            hrefLang={l}
            lang={l}
            aria-current={active ? 'true' : undefined}
            aria-label={localeNames[l]}
            className={cn(
              'inline-flex h-8 min-w-10 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors',
              active
                ? 'border border-border-strong bg-background text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {l.toUpperCase()}
          </Link>
        )
      })}
    </div>
  )
}
