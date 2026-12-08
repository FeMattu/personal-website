import { getTranslations } from 'next-intl/server'
import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'

export default async function NotFound() {
  const t = await getTranslations('notFound')
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-[1200px] flex-col justify-center px-6 py-24"
    >
      <p className="font-mono text-xs text-brand-text">404</p>
      <h1 className="text-page-title mt-4">{t('title')}</h1>
      <p className="text-lead mt-6 max-w-[520px]">{t('text')}</p>
      <Button asChild className="mt-8 h-11 w-fit px-5">
        <Link href="/">{t('back')}</Link>
      </Button>
    </main>
  )
}
