'use client'

import { Camera } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { deletePhotos, movePhotos, reorderPhotos, setPhotoOnHome } from '@/actions/admin/photos'
import { saveSite } from '@/actions/admin/site'
import { AdminCard, AdminPageTitle } from '@/components/admin/form/admin-card'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { Dropzone, IMAGE_ACCEPT } from '@/components/admin/form/dropzone'
import { EditLocaleProvider, EditLocaleTabs, LTextField } from '@/components/admin/form/fields'
import { SortableList } from '@/components/admin/form/sortable-list'
import { uploadPhoto } from '@/components/admin/form/upload'
import { DraftHeader } from '@/components/admin/shell/page-header'
import { useAutosave, type Autosave, type SaveStatus } from '@/components/admin/shell/autosave'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LIMITS, type Photo, type PhotoCategory, type SiteContent } from '@/lib/content/schema'
import type { PhotoUpdate } from '@/lib/validation/admin'
import { CategoriesDialog } from './categories-dialog'
import { NO_CATEGORY, PhotoDetails, categoryLabel, toPhotoUpdate } from './photo-details'
import { PhotoTile } from './photo-tile'

type Photography = SiteContent['photography']

const ALL = 'all'
const PHOTO_TYPES = IMAGE_ACCEPT.split(',')
const PHOTO_EXTENSION = /\.(jpe?g|png|webp|avif)$/i
const isPhotoFile = (file: File) =>
  PHOTO_TYPES.includes(file.type) || (file.type === '' && PHOTO_EXTENSION.test(file.name))

const STATUS_RANK: Record<SaveStatus, number> = { idle: 0, saved: 1, dirty: 2, saving: 3, error: 4 }

/** One header status / flush for the two autosaved forms of the page (photo details + gallery texts). */
function combineAutosaves(list: Autosave[]): Autosave {
  const status = list.reduce<SaveStatus>(
    (acc, a) => (STATUS_RANK[a.status] > STATUS_RANK[acc] ? a.status : acc),
    'idle',
  )
  const savedAt = list.reduce<Date | null>(
    (acc, a) => (a.savedAt && (!acc || a.savedAt > acc) ? a.savedAt : acc),
    null,
  )
  return {
    status,
    savedAt,
    errors: Object.fromEntries(list.flatMap((a) => Object.entries(a.errors))),
    flush: async () => (await Promise.all(list.map((a) => a.flush()))).every(Boolean),
  }
}

/**
 * Fresh server rows replace the local list, except the editable fields of the photo open in the details card:
 * those are always at least as new locally (typing may continue while an autosave round-trip is in flight).
 */
function mergeServerPhotos(
  server: Photo[],
  local: Photo[],
  activeId: string | null,
  categoryIds: Set<string>,
): Photo[] {
  const current = activeId ? local.find((p) => p.id === activeId) : undefined
  if (!current) return server
  return server.map((p) => {
    if (p.id !== current.id) return p
    const edits = toPhotoUpdate(current)
    const categoryId =
      edits.categoryId && categoryIds.has(edits.categoryId) ? edits.categoryId : p.categoryId
    return { ...p, ...edits, categoryId }
  })
}

export function PhotoBoard({
  photos: serverPhotos,
  categories,
  photography,
}: {
  photos: Photo[]
  categories: PhotoCategory[]
  photography: Photography
}) {
  const router = useRouter()
  const [photos, setPhotos] = useState(serverPhotos)
  const [syncedFrom, setSyncedFrom] = useState(serverPhotos)
  const [activeId, setActiveId] = useState<string | null>(serverPhotos[0]?.id ?? null)
  const [selected, setSelected] = useState<string[]>([])
  const [tab, setTab] = useState<string>(ALL)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [detailsSave, setDetailsSave] = useState<Autosave | null>(null)

  const categoryIds = new Set(categories.map((c) => c.id))

  // Server data changed (an action revalidated /admin, or router.refresh() after an upload).
  if (syncedFrom !== serverPhotos) {
    setSyncedFrom(serverPhotos)
    setPhotos(mergeServerPhotos(serverPhotos, photos, activeId, categoryIds))
  }

  const [texts, setTexts] = useState(photography)
  const textsSave = useAutosave(texts, (value) => saveSite({ photography: value }, 'photography'))
  const autosave = combineAutosaves(detailsSave ? [detailsSave, textsSave] : [textsSave])

  const currentTab = tab === ALL || categoryIds.has(tab) ? tab : ALL
  const visible = currentTab === ALL ? photos : photos.filter((p) => p.categoryId === currentTab)
  const active = activeId ? (photos.find((p) => p.id === activeId) ?? null) : null
  const onHome = photos.filter((p) => p.showOnHome).length
  const selectedIds = selected.filter((id) => photos.some((p) => p.id === id))
  const categoryName = (id: string | null) => {
    const category = id ? categories.find((c) => c.id === id) : undefined
    return category ? categoryLabel(category) : null
  }

  /** Opens another photo in the details card, saving the current one first (its autosave timer dies on unmount). */
  const activate = (id: string | null) => {
    if (id === activeId) return
    void detailsSave?.flush()
    setDetailsSave(null)
    setActiveId(id)
  }

  const changeTab = (value: string) => {
    setTab(value)
    const next = value === ALL ? photos : photos.filter((p) => p.categoryId === value)
    if (!next.some((p) => p.id === activeId)) activate(next[0]?.id ?? null)
  }

  const patchActive = useCallback(
    (patch: Partial<PhotoUpdate>) =>
      setPhotos((list) => list.map((p) => (p.id === activeId ? { ...p, ...patch } : p))),
    [activeId],
  )

  // ------------------------------------------------------------------ uploads

  const upload = async (files: File[]) => {
    const accepted = files.filter(isPhotoFile)
    for (const file of files.filter((f) => !isPhotoFile(f))) {
      toast.error(`${file.name}: formato non supportato (usa JPG, PNG, WebP o AVIF)`)
    }
    if (accepted.length === 0) return
    await detailsSave?.flush()
    const categoryId = currentTab === ALL ? null : currentTab
    const toastId = toast.loading(`Caricamento 1 / ${accepted.length}…`)
    let added = 0
    let lastId: string | null = null
    for (const [index, file] of accepted.entries()) {
      setProgress({ done: index + 1, total: accepted.length })
      toast.loading(`Caricamento ${index + 1} / ${accepted.length}…`, { id: toastId })
      const result = await uploadPhoto(file, categoryId)
      if (!result.ok) toast.error(`${file.name}: ${result.error}`)
      else if (result.data.duplicate) toast.info(`${file.name} è già nella galleria: saltata`)
      else {
        added++
        lastId = result.data.photoId
      }
    }
    toast.dismiss(toastId)
    setProgress(null)
    if (added > 0) {
      toast.success(added === 1 ? 'Foto caricata' : `${added} foto caricate`)
      if (!activeId) setActiveId(lastId)
      router.refresh()
    }
  }

  // ------------------------------------------------------------------ single-photo actions

  const toggleHome = async (photo: Photo) => {
    const next = !photo.showOnHome
    if (next && onHome >= LIMITS.homePhotos) {
      toast.info(`In home ci stanno al massimo ${LIMITS.homePhotos} foto: togline una prima`)
      return
    }
    setPhotos((list) => list.map((p) => (p.id === photo.id ? { ...p, showOnHome: next } : p)))
    const result = await setPhotoOnHome(photo.id, next)
    if (!result.ok) {
      setPhotos((list) => list.map((p) => (p.id === photo.id ? { ...p, showOnHome: !next } : p)))
      toast.error(result.error)
    }
  }

  const reorder = async (next: Photo[]) => {
    const previous = photos
    setPhotos(next)
    const result = await reorderPhotos(next.map((p) => p.id))
    if (!result.ok) {
      setPhotos(previous)
      toast.error(result.error)
    }
  }

  const remove = async (ids: string[]) => {
    const result = await deletePhotos(ids)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    const gone = new Set(ids)
    if (activeId && gone.has(activeId)) {
      const index = visible.findIndex((p) => p.id === activeId)
      const rest = visible.filter((p) => !gone.has(p.id))
      setDetailsSave(null)
      setActiveId(rest[Math.min(Math.max(index, 0), rest.length - 1)]?.id ?? null)
    }
    setPhotos((list) => list.filter((p) => !gone.has(p.id)))
    setSelected((list) => list.filter((id) => !gone.has(id)))
    toast.success(ids.length === 1 ? 'Foto eliminata' : `${ids.length} foto eliminate`)
  }

  const move = async (value: string) => {
    const ids = selectedIds
    if (ids.length === 0) return
    const categoryId = value === NO_CATEGORY ? null : value
    const result = await movePhotos(ids, categoryId)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    const moved = new Set(ids)
    setPhotos((list) => list.map((p) => (moved.has(p.id) ? { ...p, categoryId } : p)))
    setSelected([])
    toast.success(ids.length === 1 ? 'Foto spostata' : `${ids.length} foto spostate`)
  }

  const setSelectedOne = (id: string, on: boolean) =>
    setSelected((list) =>
      on ? [...list.filter((x) => x !== id), id] : list.filter((x) => x !== id),
    )

  const reorderEnabled = currentTab === ALL && visible.length > 1

  return (
    <>
      <DraftHeader
        crumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Fotografia' }]}
        autosave={autosave}
      />
      <main className="mx-auto max-w-[1320px] p-4 sm:p-7">
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="@container min-w-0">
            <AdminPageTitle
              title="Fotografia"
              description={`Le foto con la stella compaiono nella striscia in home (massimo ${LIMITS.homePhotos}). Trascina per riordinare.`}
            />

            <Dropzone
              multiple
              compact
              busy={progress !== null}
              onFiles={(files) => void upload(files)}
              title="Trascina qui le foto o"
              browse="sfoglia file"
              hint="JPG, PNG, WebP o AVIF, i dati EXIF vengono letti automaticamente"
              className="mb-6 py-7"
            >
              {progress ? (
                <p role="status" className="text-xs text-muted-foreground tabular-nums">
                  Caricamento {progress.done} / {progress.total}…
                </p>
              ) : null}
            </Dropzone>

            <Tabs value={currentTab} onValueChange={changeTab} className="gap-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <TabsList
                  aria-label="Categorie"
                  className="h-10 max-w-full flex-wrap group-data-horizontal/tabs:h-auto"
                >
                  <TabsTrigger value={ALL} className="h-8 px-3">
                    Tutte{' '}
                    <span className="text-muted-foreground tabular-nums">{photos.length}</span>
                  </TabsTrigger>
                  {categories.map((c) => (
                    <TabsTrigger key={c.id} value={c.id} className="h-8 px-3">
                      {categoryLabel(c)}{' '}
                      <span className="text-muted-foreground tabular-nums">
                        {photos.filter((p) => p.categoryId === c.id).length}
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>
                <CategoriesDialog categories={categories} />
                <p className="ml-auto text-sm text-muted-foreground tabular-nums">
                  {onHome} / {LIMITS.homePhotos} in home
                </p>
              </div>

              {selectedIds.length > 0 ? (
                <div
                  role="region"
                  aria-label="Azioni sulle foto selezionate"
                  className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-2.5"
                >
                  <span className="text-sm font-medium tabular-nums">
                    {selectedIds.length === 1
                      ? '1 selezionata'
                      : `${selectedIds.length} selezionate`}
                  </span>
                  <Select value="" onValueChange={(v) => void move(v)}>
                    <SelectTrigger aria-label="Sposta in categoria" className="h-9 w-56">
                      <SelectValue placeholder="Sposta in categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_CATEGORY}>Nessuna categoria</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {categoryLabel(c)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <ConfirmDelete
                    title={
                      selectedIds.length === 1
                        ? 'Eliminare la foto selezionata?'
                        : `Eliminare ${selectedIds.length} foto?`
                    }
                    onConfirm={() => remove(selectedIds)}
                    trigger={
                      <Button variant="destructive" className="h-9 px-3">
                        Elimina
                      </Button>
                    }
                  />
                  <Button
                    variant="ghost"
                    className="ml-auto h-9 px-3"
                    onClick={() => setSelected([])}
                  >
                    Annulla
                  </Button>
                </div>
              ) : null}

              <TabsContent value={currentTab}>
                {visible.length > 0 ? (
                  <SortableList
                    items={visible}
                    onReorder={(next) => void reorder(next)}
                    layout="grid"
                    className="grid grid-cols-2 gap-4 @lg:grid-cols-3 @3xl:grid-cols-4"
                    renderItem={(photo, handle, _index, dragging) => (
                      <PhotoTile
                        photo={photo}
                        categoryName={categoryName(photo.categoryId)}
                        active={photo.id === activeId}
                        selected={selectedIds.includes(photo.id)}
                        homeFull={!photo.showOnHome && onHome >= LIMITS.homePhotos}
                        handle={reorderEnabled ? handle : null}
                        dragging={dragging}
                        onActivate={() => activate(photo.id)}
                        onSelect={(on) => setSelectedOne(photo.id, on)}
                        onToggleHome={() => void toggleHome(photo)}
                      />
                    )}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-14 text-center">
                    <Camera className="size-6 text-muted-foreground" aria-hidden />
                    <p className="font-medium">
                      {photos.length === 0
                        ? 'Nessuna foto ancora'
                        : 'Nessuna foto in questa categoria'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {photos.length === 0
                        ? 'Trascina le foto nell’area qui sopra per iniziare.'
                        : 'Le foto caricate da questa scheda finiscono direttamente in questa categoria.'}
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            <EditLocaleProvider>
              <AdminCard
                title="Testi della galleria"
                description="Introduzione della pagina Fotografia e testo della striscia in home."
                action={<EditLocaleTabs />}
                className="mt-8"
                bodyClassName="space-y-5"
              >
                <LTextField
                  label="Introduzione della pagina Fotografia"
                  value={texts.intro}
                  onChange={(intro) => setTexts((t) => ({ ...t, intro }))}
                  multiline
                  rows={3}
                  maxLength={400}
                  error={textsSave.errors['photography.intro.en']}
                />
                <LTextField
                  label="Testo della striscia in home"
                  value={texts.homeIntro}
                  onChange={(homeIntro) => setTexts((t) => ({ ...t, homeIntro }))}
                  multiline
                  rows={2}
                  maxLength={300}
                  error={textsSave.errors['photography.homeIntro.en']}
                />
              </AdminCard>
            </EditLocaleProvider>
          </div>

          <div className="lg:sticky lg:top-20">
            {active ? (
              <PhotoDetails
                key={active.id}
                photo={active}
                categories={categories}
                onChange={patchActive}
                onAutosave={setDetailsSave}
                onDelete={() => remove([active.id])}
              />
            ) : (
              <AdminCard title="Dettagli foto">
                <p className="text-sm text-muted-foreground">
                  {photos.length === 0
                    ? 'Carica una foto per modificarne titolo, categoria e testo alternativo.'
                    : 'Seleziona una foto per modificarne i dettagli.'}
                </p>
              </AdminCard>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
