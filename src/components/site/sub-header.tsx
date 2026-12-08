import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'

/** Minimal header of the inner pages: "← back" on the left, an action / breadcrumb on the right. */
export function SubHeader({
  backHref,
  backLabel,
  right,
}: {
  backHref: string
  backLabel: string
  right?: ReactNode
}) {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-6">
        <Link
          href={backHref}
          className="-ml-2 inline-flex h-10 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {backLabel}
        </Link>
        {right}
      </div>
    </header>
  )
}
