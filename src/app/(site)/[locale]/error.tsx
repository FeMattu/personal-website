'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('error')
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-[1200px] flex-col justify-center px-6 py-24"
    >
      <h1 className="text-section">{t('title')}</h1>
      <p className="text-lead mt-4 max-w-[520px]">{t('text')}</p>
      <Button onClick={reset} className="mt-8 h-11 w-fit px-5">
        {t('retry')}
      </Button>
    </main>
  )
}
