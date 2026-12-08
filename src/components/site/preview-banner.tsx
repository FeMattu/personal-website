import { getTranslations } from 'next-intl/server'

/** Shown only in Draft Mode (admin "Anteprima"): the page renders unpublished drafts. */
export async function PreviewBanner({ path }: { path: string }) {
  const t = await getTranslations('preview')
  return (
    <div className="sticky top-0 z-50 bg-warning text-black">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-6 py-2 text-xs font-medium">
        <p>{t('banner')}</p>
        <a
          href={`/api/draft?disable=1&to=${encodeURIComponent(path)}`}
          className="underline underline-offset-2"
        >
          {t('exit')}
        </a>
      </div>
    </div>
  )
}
