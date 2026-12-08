import { ArrowUp } from 'lucide-react'
import NextLink from 'next/link'
import { getTranslations } from 'next-intl/server'

/** Footer (§4.1.10): copyright, discreet "Admin" link, back to top. */
export async function SiteFooter({ name }: { name: string }) {
  const t = await getTranslations('nav')
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-muted-foreground">
        <p>
          © {new Date().getFullYear()} {name}
        </p>
        <NextLink
          href="/admin"
          prefetch={false}
          className="inline-flex h-10 items-center px-2 hover:text-foreground"
        >
          {t('admin')}
        </NextLink>
        <a href="#top" className="inline-flex h-10 items-center gap-1.5 px-2 hover:text-foreground">
          {t('backToTop')}
          <ArrowUp className="size-3.5" aria-hidden />
        </a>
      </div>
    </footer>
  )
}
