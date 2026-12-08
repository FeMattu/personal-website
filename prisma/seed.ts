/**
 * Idempotent seed: creates only what is missing (upserts with an EMPTY `update`, singleton created once),
 * so content edited from the admin is never overwritten. Publishes a first snapshot only when none exists.
 * Runs with the `react-server` export condition (prisma.config.ts) so `server-only` modules can be imported.
 */
import 'dotenv/config'
import { prisma } from '../src/lib/db/prisma'
import { latestPublication, publishWorkingCopy } from '../src/lib/db/repositories/publication'
import { entries, photoCategories, projects, site, skillGroups } from './seed-data'

const json = <T>(value: T) => value as unknown as object
const day = (iso: string | null) => (iso ? new Date(`${iso}T00:00:00Z`) : null)

async function main() {
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, content: json(site) },
    update: {},
  })

  for (const [position, p] of projects.entries()) {
    await prisma.project.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        ...p,
        summary: json(p.summary),
        role: json(p.role),
        links: json(p.links),
        sections: json(p.sections),
        gallery: json([]),
        position,
        status: 'PUBLISHED',
      },
    })
  }

  const kindPosition = { EXPERIENCE: 0, EDUCATION: 0 }
  for (const e of entries) {
    const position = kindPosition[e.kind]++
    const project = e.project
      ? await prisma.project.findUnique({ where: { slug: e.project } })
      : null
    await prisma.entry.upsert({
      where: { slug: e.slug },
      update: {},
      create: {
        kind: e.kind,
        slug: e.slug,
        org: e.org,
        initials: e.initials,
        about: json(e.about),
        place: e.place,
        startDate: day(e.startDate),
        endDate: day(e.endDate),
        periodLabel: e.periodLabel ?? null,
        note: e.note ? json(e.note) : undefined,
        skills: e.skills,
        projectId: project?.id ?? null,
        visible: true,
        position,
        roles: {
          create: e.roles.map((r, i) => ({
            title: json(r.title),
            period: r.period,
            points: json(r.points),
            position: i,
          })),
        },
      },
    })
  }

  if ((await prisma.skillGroup.count()) === 0) {
    await prisma.skillGroup.createMany({
      data: skillGroups.map((g, position) => ({ label: json(g.label), items: g.items, position })),
    })
  }
  if ((await prisma.photoCategory.count()) === 0) {
    await prisma.photoCategory.createMany({
      data: photoCategories.map((name, position) => ({ name: json(name), position })),
    })
  }

  if (!(await latestPublication())) {
    await publishWorkingCopy()
    console.log('Seed: first publication created')
  }
  console.log('Seed: done')
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
