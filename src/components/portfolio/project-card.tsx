import { Link } from '@/i18n/navigation'
import { displayUrl } from '@/lib/content/format'
import type { Project } from '@/lib/content/schema'
import { tr } from '@/lib/i18n/text'
import { BrowserFrame } from './browser-frame'
import { Tag } from './tag'

/** BrowserFrame + tags + title + year + one-line description; hover raises the border (§3.4). */
export function ProjectCard({
  project,
  locale,
  placeholder,
}: {
  project: Project
  locale: string
  placeholder: string
}) {
  const url = displayUrl(project.liveUrl) || project.slug
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group flex w-full flex-col overflow-hidden rounded-xl border bg-card transition-colors duration-200 hover:border-border-strong"
    >
      <BrowserFrame
        url={url}
        imageKey={project.previewKey}
        alt=""
        placeholder={placeholder}
        sizes="(min-width: 768px) 580px, 100vw"
      />
      <div className="flex flex-1 flex-col gap-3 border-t p-5">
        {project.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {project.tags.slice(0, 3).map((tag) => (
              <Tag key={tag}>{tag}</Tag>
            ))}
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-xl font-semibold tracking-[-0.02em]">{project.title}</h3>
          <span className="font-mono text-xs text-muted-foreground">{project.year}</span>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {tr(project.summary, locale)}
        </p>
      </div>
    </Link>
  )
}
