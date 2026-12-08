import type { ReactNode } from 'react'
import { pad2 } from '@/lib/content/format'
import { cn } from '@/lib/utils'

/** Mono section number in brand blue + H2 + optional right-aligned action (§3.4). */
export function SectionHeading({
  index,
  title,
  id,
  action,
  className,
}: {
  index: number
  title: string
  id?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2', className)}>
      <div>
        <p className="mb-2 font-mono text-xs font-medium text-brand-text">{pad2(index)}</p>
        <h2 id={id} className="text-section">
          {title}
        </h2>
      </div>
      {action ? <div className="text-sm">{action}</div> : null}
    </div>
  )
}
