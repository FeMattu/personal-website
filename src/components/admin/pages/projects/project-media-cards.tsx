'use client'

import { Loader2, RefreshCw, X } from 'lucide-react'
import Image from 'next/image'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { refreshScreenshot } from '@/actions/admin/projects'
import { AdminCard } from '@/components/admin/form/admin-card'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { Dropzone } from '@/components/admin/form/dropzone'
import { useEditLocale } from '@/components/admin/form/fields'
import { DragHandle, SortableList } from '@/components/admin/form/sortable-list'
import { uploadFile } from '@/components/admin/form/upload'
import { BrowserFrame } from '@/components/portfolio/browser-frame'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { displayUrl } from '@/lib/content/format'
import { PREVIEW_MODES, type GalleryImage, type PreviewMode } from '@/lib/content/schema'
import { mediaUrl } from '@/lib/media'
import { cn } from '@/lib/utils'
import type { ProjectCardProps } from './project-editor'

const MAX_GALLERY = 40
/** Fallback size when the upload endpoint cannot read the image dimensions. */
const FALLBACK_SIZE = { width: 1600, height: 1000 }

const PREVIEW_OPTIONS: Record<PreviewMode, { title: string; hint: string }> = {
  AUTO: { title: 'Screenshot dal link', hint: "Generato dall'URL live" },
  UPLOAD: { title: 'Carica immagine', hint: 'Per siti privati o NDA' },
  NONE: { title: 'Nessuna', hint: 'Solo testo' },
}

const isPreviewMode = (v: string): v is PreviewMode =>
  (PREVIEW_MODES as readonly string[]).includes(v)

/** «Anteprima del sito»: the image inside the browser frame, in home and on the detail page. */
export function SitePreviewCard({
  input,
  update,
  errors,
  projectId,
  flush,
}: ProjectCardProps & { projectId: string; flush: () => Promise<boolean> }) {
  const urlId = useId()
  const [capturing, setCapturing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const mode = input.previewMode
  const liveUrl = input.liveUrl ?? ''
  const urlError = errors.liveUrl

  const onRefresh = async () => {
    if (!liveUrl.trim()) {
      toast.error("Inserisci prima l'URL del sito live")
      return
    }
    setCapturing(true)
    try {
      // The server reads the saved project: persist pending edits (e.g. the URL just typed) first.
      if (!(await flush())) return
      const result = await refreshScreenshot(projectId, liveUrl.trim())
      if (result.ok && result.data) {
        const previewKey = result.data
        update({ previewKey })
        toast.success('Screenshot aggiornato')
      } else if (!result.ok) toast.error(result.error)
    } finally {
      setCapturing(false)
    }
  }

  const onUpload = async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setUploading(true)
    const result = await uploadFile('preview', file)
    setUploading(false)
    if (result.ok) update({ previewKey: result.data.key })
    else toast.error(result.error)
  }

  return (
    <AdminCard
      title="Anteprima del sito"
      description="L'immagine dentro la finestra del browser, in home e nel dettaglio."
      bodyClassName="space-y-4"
    >
      <RadioGroup
        value={mode}
        onValueChange={(v) => isPreviewMode(v) && update({ previewMode: v })}
        aria-label="Tipo di anteprima"
        className="grid gap-3 sm:grid-cols-3"
      >
        {PREVIEW_MODES.map((value) => {
          const option = PREVIEW_OPTIONS[value]
          const id = `${urlId}-${value}`
          return (
            <label
              key={value}
              htmlFor={id}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors hover:border-border-strong',
                mode === value && 'border-primary bg-brand-subtle hover:border-primary',
              )}
            >
              <RadioGroupItem id={id} value={value} className="mt-0.5" />
              <span className="min-w-0">
                <span className="block text-sm font-medium">{option.title}</span>
                <span className="block text-xs text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          )
        })}
      </RadioGroup>

      {mode !== 'NONE' ? (
        <div className="space-y-1.5">
          <label htmlFor={urlId} className="sr-only">
            URL del sito live
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id={urlId}
              value={liveUrl}
              placeholder="https://"
              aria-invalid={!!urlError}
              onChange={(e) => update({ liveUrl: e.target.value === '' ? null : e.target.value })}
              className="h-10 flex-1 font-mono text-sm"
            />
            {mode === 'AUTO' ? (
              <Button
                type="button"
                variant="outline"
                className="h-10 px-3.5"
                onClick={() => void onRefresh()}
                disabled={capturing}
              >
                {capturing ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <RefreshCw aria-hidden />
                )}
                {capturing ? 'Screenshot in corso…' : 'Aggiorna screenshot'}
              </Button>
            ) : null}
          </div>
          {urlError ? (
            <p className="text-xs text-destructive-text" role="alert">
              {urlError}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {mode === 'AUTO'
                ? 'Lo screenshot viene catturato dal link e salvato come immagine.'
                : 'Facoltativo: compare nella barra del browser e nell’elenco.'}
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Nessuna immagine: la card mostra solo il testo del progetto.
        </p>
      )}

      {mode === 'UPLOAD' ? (
        <Dropzone
          onFiles={(files) => void onUpload(files)}
          busy={uploading}
          compact
          title={
            input.previewKey
              ? 'Sostituisci l’immagine: trascinala qui o'
              : 'Trascina qui l’immagine o'
          }
          hint="JPG, PNG, WebP o AVIF · consigliato 16:9"
        />
      ) : null}

      {mode !== 'NONE' ? (
        <div className="max-w-[560px] overflow-hidden rounded-xl border">
          <BrowserFrame
            url={displayUrl(input.liveUrl) || `/projects/${input.slug}`}
            imageKey={input.previewKey}
            alt="Anteprima del sito"
            placeholder={
              mode === 'AUTO'
                ? 'Nessuno screenshot: premi «Aggiorna screenshot»'
                : 'Nessuna immagine caricata'
            }
            sizes="560px"
            action={
              input.previewKey ? (
                <button
                  type="button"
                  onClick={() => update({ previewKey: null })}
                  className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                  aria-label="Rimuovi l’immagine di anteprima"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              ) : null
            }
          />
        </div>
      ) : null}
    </AdminCard>
  )
}

type GalleryItem = GalleryImage & { id: string }

/** «Galleria»: images with a translatable caption; drag to reorder. */
export function GalleryCard({ input, update }: ProjectCardProps) {
  const { locale } = useEditLocale()
  const [uploading, setUploading] = useState(false)
  const items: GalleryItem[] = input.gallery.map((img) => ({ ...img, id: img.key }))
  const full = input.gallery.length >= MAX_GALLERY

  const setCaption = (key: string, text: string) =>
    update((prev) => ({
      gallery: prev.gallery.map((img) =>
        img.key === key ? { ...img, caption: { ...img.caption, [locale]: text } } : img,
      ),
    }))
  const remove = (key: string) =>
    update((prev) => ({ gallery: prev.gallery.filter((img) => img.key !== key) }))

  const onFiles = async (files: File[]) => {
    setUploading(true)
    for (const file of files) {
      const result = await uploadFile('gallery', file)
      if (!result.ok) {
        toast.error(`${file.name}: ${result.error}`)
        continue
      }
      const { key, width, height } = result.data
      update((prev) =>
        prev.gallery.length >= MAX_GALLERY || prev.gallery.some((img) => img.key === key)
          ? {}
          : {
              gallery: [
                ...prev.gallery,
                {
                  key,
                  caption: { en: '' },
                  width: width && width > 0 ? Math.round(width) : FALLBACK_SIZE.width,
                  height: height && height > 0 ? Math.round(height) : FALLBACK_SIZE.height,
                },
              ],
            },
      )
    }
    setUploading(false)
  }

  return (
    <AdminCard
      title="Galleria"
      description="Immagini in fondo alla pagina di dettaglio. Trascina per riordinarle."
      action={
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {input.gallery.length} / {MAX_GALLERY}
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SortableList
          items={items}
          as="div"
          layout="grid"
          className="contents"
          onReorder={(next) => update({ gallery: next.map(({ id: _id, ...img }) => img) })}
          renderItem={(img, handle, index) => {
            const caption = (img.caption as Record<string, string | undefined>)[locale] ?? ''
            return (
              <figure className="space-y-2">
                <div className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-surface">
                  <Image
                    src={mediaUrl(img.key)}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 240px, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-x-1.5 top-1.5 flex justify-between">
                    <DragHandle
                      handle={handle}
                      label={`immagine ${index + 1}`}
                      className="bg-background/85 backdrop-blur hover:bg-background"
                    />
                    <ConfirmDelete
                      title="Rimuovere l’immagine dalla galleria?"
                      onConfirm={() => remove(img.key)}
                      trigger={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="bg-background/85 text-destructive-text backdrop-blur hover:bg-background hover:text-destructive-text"
                          aria-label={`Rimuovi l’immagine ${index + 1}`}
                        >
                          <X aria-hidden />
                        </Button>
                      }
                    />
                  </div>
                </div>
                <Input
                  value={caption}
                  maxLength={160}
                  placeholder={locale === 'en' ? 'Didascalia' : img.caption.en || 'Didascalia'}
                  aria-label={`Didascalia dell’immagine ${index + 1} (${locale.toUpperCase()})`}
                  onChange={(e) => setCaption(img.key, e.target.value)}
                  className="h-9 text-sm"
                />
              </figure>
            )
          }}
        />
        {!full ? (
          <Dropzone
            onFiles={(files) => void onFiles(files)}
            multiple
            busy={uploading}
            title="Aggiungi immagini:"
            browse="sfoglia"
            hint="o trascinale qui"
            className="aspect-[4/3] px-4 py-4"
          />
        ) : null}
      </div>
    </AdminCard>
  )
}
