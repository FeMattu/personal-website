import { SectionHeading } from '@/components/portfolio/section-heading'
import { Tag } from '@/components/portfolio/tag'
import { Separator } from '@/components/ui/separator'

/** 03 Skills: groups of secondary badges + interests (§4.1.6). */
export function SkillsCard({
  title,
  interestsLabel,
  groups,
  interests,
}: {
  title: string
  interestsLabel: string
  groups: { label: string; items: string[] }[]
  interests: string[]
}) {
  return (
    <section aria-labelledby="skills" className="min-w-0 scroll-mt-20">
      <SectionHeading index={3} id="skills" title={title} />
      <div className="rounded-xl border bg-card p-5">
        <div className="space-y-5">
          {groups.map((g) => (
            <div key={g.label}>
              <p className="mb-2 text-xs text-muted-foreground">{g.label}</p>
              <ul className="flex flex-wrap gap-1.5">
                {g.items.map((item) => (
                  <li key={item}>
                    <Tag variant="secondary">{item}</Tag>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {interests.length > 0 ? (
          <>
            <Separator className="my-5" />
            <p className="mb-2 text-xs text-muted-foreground">{interestsLabel}</p>
            <p className="text-sm leading-relaxed text-subtle">{interests.join(' · ')}</p>
          </>
        ) : null}
      </div>
    </section>
  )
}
