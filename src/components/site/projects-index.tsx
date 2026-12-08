'use client'

import { useState } from 'react'
import { BrowserFrame } from '@/components/portfolio/browser-frame'
import { Tag } from '@/components/portfolio/tag'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

export interface ProjectRowView {
  slug: string
  title: string
  type: string
  year: number
  category: string
  summary: string
  stack: string[]
  previewKey: string | null
  url: string
}

/**
 * Projects index (§4.2, after p5aholic.me/projects): big rows on the left, sticky 4:3 preview on the right.
 * Hover AND keyboard focus make a row active (preview follows); category tabs filter the list.
 */
export function ProjectsIndex({
  projects,
  categories,
  labels,
}: {
  projects: ProjectRowView[]
  categories: string[]
  labels: { all: string; filter: string; previewOf: string; empty: string }
}) {
  const ALL = '__all'
  const [filter, setFilter] = useState(ALL)
  const visible = filter === ALL ? projects : projects.filter((p) => p.category === filter)
  const [activeSlug, setActiveSlug] = useState<string | null>(projects[0]?.slug ?? null)
  const active = visible.find((p) => p.slug === activeSlug) ?? visible[0]

  return (
    <Tabs
      value={filter}
      onValueChange={(value) => {
        setFilter(value)
        const first = value === ALL ? projects[0] : projects.find((p) => p.category === value)
        setActiveSlug(first?.slug ?? null)
      }}
      className="flex-col gap-10"
    >
      {categories.length > 1 ? (
        <TabsList aria-label={labels.filter} className="h-10 group-data-horizontal/tabs:h-10">
          <TabsTrigger value={ALL} className="px-3.5">
            {labels.all}
          </TabsTrigger>
          {categories.map((c) => (
            <TabsTrigger key={c} value={c} className="px-3.5">
              {c}
            </TabsTrigger>
          ))}
        </TabsList>
      ) : null}

      <TabsContent
        value={filter}
        className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_480px]"
      >
        {visible.length === 0 ? (
          <p className="text-muted-foreground">{labels.empty}</p>
        ) : (
          <ol className="border-b">
            {visible.map((p, i) => {
              const isActive = p.slug === active?.slug
              return (
                <li key={p.slug} className="border-t">
                  <Link
                    href={`/projects/${p.slug}`}
                    onMouseEnter={() => setActiveSlug(p.slug)}
                    onFocus={() => setActiveSlug(p.slug)}
                    aria-current={isActive ? 'true' : undefined}
                    className="group grid grid-cols-[40px_minmax(0,1fr)_auto] items-baseline gap-x-4 py-5 sm:grid-cols-[48px_minmax(0,1fr)_auto_auto] sm:gap-x-6"
                  >
                    <span className="font-mono text-xs text-muted-foreground">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={cn(
                        'min-w-0 text-[clamp(26px,4vw,40px)] leading-[1.05] font-semibold tracking-[-0.04em] break-words transition-[padding,color] duration-200',
                        isActive ? 'pl-5 text-foreground' : 'text-dim',
                      )}
                    >
                      {p.title}
                    </span>
                    <span className="hidden text-sm text-muted-foreground sm:block">{p.type}</span>
                    <span className="font-mono text-xs text-muted-foreground">{p.year}</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}

        {active ? (
          <aside
            aria-live="polite"
            className="sticky top-8 hidden overflow-hidden rounded-xl border bg-card lg:block"
          >
            <BrowserFrame
              url={active.url}
              imageKey={active.previewKey}
              alt=""
              ratio="4/3"
              sizes="480px"
              placeholder={labels.previewOf.replace('{title}', active.title)}
            />
            <div className="space-y-4 border-t p-6">
              <p className="text-[15px] leading-relaxed">{active.summary}</p>
              {active.stack.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {active.stack.map((s) => (
                    <Tag key={s} variant="secondary">
                      {s}
                    </Tag>
                  ))}
                </div>
              ) : null}
            </div>
          </aside>
        ) : null}
      </TabsContent>
    </Tabs>
  )
}
