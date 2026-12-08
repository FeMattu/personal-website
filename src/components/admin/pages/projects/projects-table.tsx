'use client'

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ImageIcon, Loader2, Plus, Search, Trash2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import {
  createProject,
  deleteProject,
  reorderProjects,
  setProjectFeatured,
} from '@/actions/admin/projects'
import { AdminPageTitle } from '@/components/admin/form/admin-card'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { DragHandle, type HandleProps } from '@/components/admin/form/sortable-list'
import { AdminPageHeader, SaveStatusText } from '@/components/admin/shell/page-header'
import { Tag } from '@/components/portfolio/tag'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { displayUrl } from '@/lib/content/format'
import { LIMITS, type Project } from '@/lib/content/schema'
import { mediaUrl } from '@/lib/media'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'published' | 'draft'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tutti' },
  { value: 'published', label: 'Pubblicati' },
  { value: 'draft', label: 'Bozze' },
]

const isFilter = (v: string): v is Filter => FILTERS.some((f) => f.value === v)

function matches(project: Project, filter: Filter, query: string): boolean {
  if (filter === 'published' && project.status !== 'PUBLISHED') return false
  if (filter === 'draft' && project.status !== 'DRAFT') return false
  if (!query) return true
  const haystack = [
    project.title,
    project.slug,
    project.category,
    project.liveUrl ?? '',
    ...project.tags,
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(query)
}

/** A5: the admin list of projects. Order here = order on the site; at most 4 featured in home. */
export function ProjectsTable({ projects }: { projects: Project[] }) {
  const router = useRouter()
  // Optimistic copy of the server list, re-synced whenever the server sends a new one (router.refresh()).
  const [rows, setRows] = useState(projects)
  const [source, setSource] = useState(projects)
  if (source !== projects) {
    setSource(projects)
    setRows(projects)
  }
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [creating, startCreate] = useTransition()

  const q = query.trim().toLowerCase()
  const visible = rows.filter((p) => matches(p, filter, q))
  const canDrag = filter === 'all' && q === ''
  const featuredCount = rows.filter((p) => p.featured).length
  const slotsFull = featuredCount >= LIMITS.featuredProjects

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onCreate = () =>
    startCreate(async () => {
      const result = await createProject()
      if (result.ok && result.data) router.push(`/admin/projects/${result.data}`)
      else if (!result.ok) toast.error(result.error)
    })

  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!canDrag || !over || active.id === over.id) return
    const from = rows.findIndex((p) => p.id === active.id)
    const to = rows.findIndex((p) => p.id === over.id)
    if (from < 0 || to < 0) return
    const previous = rows
    const next = arrayMove(rows, from, to)
    setRows(next)
    const result = await reorderProjects(next.map((p) => p.id))
    if (result.ok) router.refresh()
    else {
      setRows(previous)
      toast.error(result.error)
    }
  }

  const onFeatured = async (project: Project, featured: boolean) => {
    setRows((list) => list.map((p) => (p.id === project.id ? { ...p, featured } : p)))
    const result = await setProjectFeatured(project.id, featured)
    if (result.ok) router.refresh()
    else {
      setRows((list) => list.map((p) => (p.id === project.id ? { ...p, featured: !featured } : p)))
      toast.error(result.error)
    }
  }

  const onDelete = async (project: Project) => {
    const result = await deleteProject(project.id, project.title)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setRows((list) => list.filter((p) => p.id !== project.id))
    toast.success('Progetto eliminato')
    router.refresh()
  }

  return (
    <>
      <AdminPageHeader
        crumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Progetti' }]}
        status={<SaveStatusText />}
        actions={
          <Button
            className="h-9 px-3.5 hover:bg-primary-hover"
            onClick={onCreate}
            disabled={creating}
          >
            {creating ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}
            Nuovo progetto
          </Button>
        }
      />
      <main className="mx-auto max-w-[1120px] p-4 sm:p-7">
        <AdminPageTitle
          title="Portfolio progetti"
          description="I progetti «In evidenza» compaiono in home (massimo 4). L'ordine qui è l'ordine sul sito."
        />

        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca progetti…"
              aria-label="Cerca progetti"
              className="h-10 pl-9"
            />
          </div>
          <Tabs value={filter} onValueChange={(v) => isFilter(v) && setFilter(v)}>
            <TabsList
              aria-label="Filtra per stato"
              className="h-10 group-data-horizontal/tabs:h-10"
            >
              {FILTERS.map((f) => (
                <TabsTrigger key={f.value} value={f.value} className="px-3.5">
                  {f.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <p className="ml-auto text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {featuredCount} / {LIMITS.featuredProjects} in evidenza
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border bg-card">
          {rows.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-muted-foreground">
              Nessun progetto. Crea il primo con «Nuovo progetto».
            </p>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={(e) => void onDragEnd(e)}
            >
              <SortableContext
                items={visible.map((p) => p.id)}
                strategy={verticalListSortingStrategy}
              >
                <Table className="min-w-[880px]">
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-12">
                        <span className="sr-only">Ordine</span>
                      </TableHead>
                      <TableHead className="text-muted-foreground">Progetto</TableHead>
                      <TableHead className="text-muted-foreground">Tipo</TableHead>
                      <TableHead className="text-muted-foreground">Anno</TableHead>
                      <TableHead className="text-muted-foreground">Stato</TableHead>
                      <TableHead className="text-muted-foreground">In evidenza</TableHead>
                      <TableHead className="pr-5 text-right text-muted-foreground">
                        Azioni
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((project) => (
                      <ProjectRow
                        key={project.id}
                        project={project}
                        canDrag={canDrag}
                        featuredLocked={slotsFull && !project.featured}
                        onFeatured={(v) => void onFeatured(project, v)}
                        onDelete={() => onDelete(project)}
                      />
                    ))}
                  </TableBody>
                </Table>
              </SortableContext>
            </DndContext>
          )}
          {rows.length > 0 && visible.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              Nessun progetto corrisponde alla ricerca.
            </p>
          ) : null}
        </div>
        {rows.length > 1 && !canDrag ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Per riordinare i progetti torna su «Tutti» e svuota la ricerca.
          </p>
        ) : null}
      </main>
    </>
  )
}

function ProjectRow({
  project,
  canDrag,
  featuredLocked,
  onFeatured,
  onDelete,
}: {
  project: Project
  canDrag: boolean
  featuredLocked: boolean
  onFeatured: (featured: boolean) => void
  onDelete: () => Promise<void>
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: project.id,
    disabled: !canDrag,
  })
  const handle: HandleProps = {
    ...attributes,
    ...listeners,
    ref: setActivatorNodeRef,
    disabled: !canDrag,
  } as HandleProps
  const url = displayUrl(project.liveUrl)
  const type = project.tags.slice(0, 2).join(' · ') || project.category
  const thumbKey = project.previewMode === 'NONE' ? null : project.previewKey

  const featuredSwitch = (
    <Switch
      checked={project.featured}
      disabled={featuredLocked}
      onCheckedChange={onFeatured}
      aria-label={`In evidenza in home: ${project.title}`}
    />
  )

  return (
    <TableRow
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(isDragging && 'relative z-10 bg-card shadow-md')}
    >
      <TableCell className="pl-3">
        <DragHandle
          handle={handle}
          label={project.title}
          className="disabled:cursor-not-allowed disabled:opacity-40"
        />
      </TableCell>
      <TableCell className="py-3">
        <div className="flex items-center gap-3.5">
          <div className="relative h-10 w-16 shrink-0 overflow-hidden rounded-md border bg-surface">
            {thumbKey ? (
              <Image
                src={mediaUrl(thumbKey)}
                alt=""
                fill
                sizes="64px"
                className="object-cover object-top"
              />
            ) : (
              <ImageIcon className="absolute inset-0 m-auto size-4 text-dim" aria-hidden />
            )}
          </div>
          <div className="min-w-0">
            <Link
              href={`/admin/projects/${project.id}`}
              className="block max-w-[260px] truncate font-semibold hover:underline"
            >
              {project.title || 'Senza titolo'}
            </Link>
            <p className="max-w-[260px] truncate font-mono text-xs text-muted-foreground">
              {url || '—'}
            </p>
          </div>
        </div>
      </TableCell>
      <TableCell className="text-muted-foreground">{type}</TableCell>
      <TableCell className="font-mono text-xs text-muted-foreground">{project.year}</TableCell>
      <TableCell>
        {project.status === 'PUBLISHED' ? (
          <Tag variant="success">Pubblicato</Tag>
        ) : (
          <Tag variant="warning">Bozza</Tag>
        )}
      </TableCell>
      <TableCell>
        {featuredLocked ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="inline-flex rounded-full">
                {featuredSwitch}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              Hai già {LIMITS.featuredProjects} progetti in evidenza: togline uno per aggiungerne un
              altro
            </TooltipContent>
          </Tooltip>
        ) : (
          featuredSwitch
        )}
      </TableCell>
      <TableCell className="pr-5">
        <div className="flex items-center justify-end gap-1.5">
          <Button asChild variant="outline" className="h-8 px-3">
            <Link href={`/admin/projects/${project.id}`}>Modifica</Link>
          </Button>
          <ConfirmDelete
            title={`Eliminare «${project.title}»?`}
            onConfirm={onDelete}
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive-text hover:text-destructive-text"
                aria-label={`Elimina ${project.title}`}
              >
                <Trash2 aria-hidden />
              </Button>
            }
          />
        </div>
      </TableCell>
    </TableRow>
  )
}
