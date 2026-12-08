'use client'

import { FileText, Plus, Trash2, User } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { saveSite } from '@/actions/admin/site'
import { AdminCard, AdminPageTitle } from '@/components/admin/form/admin-card'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { Dropzone } from '@/components/admin/form/dropzone'
import {
  EditLocaleProvider,
  EditLocaleTabs,
  Field,
  LTextField,
  TextField,
  useEditLocale,
} from '@/components/admin/form/fields'
import { DragHandle, SortableList, type HandleProps } from '@/components/admin/form/sortable-list'
import { TagInput } from '@/components/admin/form/tag-input'
import { formatBytes, uploadFile } from '@/components/admin/form/upload'
import { useAutosave } from '@/components/admin/shell/autosave'
import { DraftHeader } from '@/components/admin/shell/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { BIO_MAX, type CvFile, type SiteContent, type Stat } from '@/lib/content/schema'
import { tr, type LText } from '@/lib/i18n/text'
import { mediaUrl } from '@/lib/media'
import { cn } from '@/lib/utils'

/** Slice of the site content edited by /admin/profile (saved with `saveSite(…, 'profile')`). */
export type ProfileValues = Pick<
  SiteContent,
  'profile' | 'availability' | 'stats' | 'interests' | 'cv' | 'seo'
>

const STATS_MAX = 8
const SITE_HOST = 'federicomattucci.tech'
const CV_LOCALES = ['en', 'it'] as const
type CvLocale = (typeof CV_LOCALES)[number]

/** First error whose zod path is `path` or below it (e.g. "profile.bio" matches "profile.bio.en"). */
function fieldError(errors: Record<string, string>, path: string): string | undefined {
  const hit = Object.keys(errors).find((k) => k === path || k.startsWith(`${path}.`))
  return hit ? errors[hit] : undefined
}

const uploadDate = (iso: string) => {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('it-IT', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Europe/Rome',
      })
}

export function ProfileForm({ initial }: { initial: ProfileValues }) {
  return (
    <EditLocaleProvider>
      <ProfileEditor initial={initial} />
    </EditLocaleProvider>
  )
}

function ProfileEditor({ initial }: { initial: ProfileValues }) {
  const [values, setValues] = useState<ProfileValues>(initial)
  const autosave = useAutosave(values, (v) => saveSite(v, 'profile'))
  const { locale } = useEditLocale()
  const err = (path: string) => fieldError(autosave.errors, path)

  const set = <K extends keyof ProfileValues>(key: K, value: ProfileValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }))
  const setProfile = (patch: Partial<ProfileValues['profile']>) =>
    setValues((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }))
  const setSeo = (patch: Partial<ProfileValues['seo']>) =>
    setValues((prev) => ({ ...prev, seo: { ...prev.seo, ...patch } }))
  const setStat = (id: string, patch: Partial<Stat>) =>
    setValues((prev) => ({
      ...prev,
      stats: prev.stats.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  const setCv = (lang: CvLocale, file: CvFile | null) =>
    setValues((prev) => ({ ...prev, cv: { ...prev.cv, [lang]: file } }))

  const addStat = () =>
    setValues((prev) =>
      prev.stats.length >= STATS_MAX
        ? prev
        : {
            ...prev,
            stats: [
              ...prev.stats,
              { id: crypto.randomUUID(), label: { en: '' }, value: '', hint: { en: '' } },
            ],
          },
    )

  return (
    <>
      <DraftHeader
        crumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Profilo e info' }]}
        autosave={autosave}
        preview="/"
      />
      <main className="mx-auto max-w-280 p-4 sm:p-7">
        <AdminPageTitle
          title="Profilo e info generali"
          description="Tutto ciò che compare nella parte alta della home."
          right={<EditLocaleTabs />}
        />

        <div className="flex flex-col gap-5">
          <PortraitCard
            portraitKey={values.profile.portraitKey}
            onChange={(portraitKey) => setProfile({ portraitKey })}
          />

          <AdminCard title={locale === 'en' ? 'Identità (inglese)' : 'Identità (italiano)'}>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label="Nome visualizzato"
                value={values.profile.name}
                onChange={(name) => setProfile({ name })}
                error={err('profile.name')}
              />
              <TextField
                label="Località"
                value={values.profile.location}
                onChange={(location) => setProfile({ location })}
                placeholder="Lucca · Pisa, Italy"
                error={err('profile.location')}
              />
              <LTextField
                label="Etichetta sopra il nome"
                value={values.profile.headline}
                onChange={(headline) => setProfile({ headline })}
                maxLength={120}
                error={err('profile.headline')}
                className="sm:col-span-2"
              />
              <LTextField
                label="Bio breve"
                value={values.profile.bio}
                onChange={(bio) => setProfile({ bio })}
                multiline
                rows={4}
                maxLength={BIO_MAX}
                hint={locale === 'en' ? 'Compare sotto il nome nella home.' : undefined}
                error={err('profile.bio')}
                className="sm:col-span-2"
              />
            </div>
          </AdminCard>

          <AdminCard
            title="Barra disponibilità"
            description="Il pallino verde e la frase in cima al sito."
            action={
              <Switch
                checked={values.availability.enabled}
                onCheckedChange={(enabled) =>
                  set('availability', { ...values.availability, enabled })
                }
                aria-label="Mostra la barra disponibilità"
                className="mt-1"
              />
            }
          >
            <LTextField
              label="Messaggio"
              value={values.availability.message}
              onChange={(message) => set('availability', { ...values.availability, message })}
              maxLength={120}
              error={err('availability.message')}
            />
          </AdminCard>

          <AdminCard
            title="Numeri chiave"
            description={`Le card sotto la hero. Consigliate 3–4, massimo ${STATS_MAX}.`}
            bodyClassName="p-0"
            action={
              <Button
                variant="outline"
                className="h-9 px-3"
                onClick={addStat}
                disabled={values.stats.length >= STATS_MAX}
              >
                <Plus aria-hidden />
                Aggiungi
              </Button>
            }
          >
            {values.stats.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                Nessun numero chiave. Aggiungine uno per mostrarlo sotto la hero.
              </p>
            ) : (
              <SortableList
                items={values.stats}
                onReorder={(stats) => set('stats', stats)}
                className="divide-y"
                itemClassName="bg-card"
                renderItem={(stat, handle, index) => (
                  <StatRow
                    stat={stat}
                    handle={handle}
                    error={err(`stats.${index}`)}
                    onChange={(patch) => setStat(stat.id, patch)}
                    onDelete={() =>
                      set(
                        'stats',
                        values.stats.filter((s) => s.id !== stat.id),
                      )
                    }
                  />
                )}
              />
            )}
          </AdminCard>

          <div className="grid gap-5 md:grid-cols-2">
            <AdminCard
              title="CV scaricabile"
              description="Un PDF per lingua: il sito offre quello della lingua del visitatore."
            >
              <div className="flex flex-col gap-3">
                {CV_LOCALES.map((lang) => (
                  <CvSlot
                    key={lang}
                    lang={lang}
                    file={values.cv[lang]}
                    onChange={(file) => setCv(lang, file)}
                  />
                ))}
              </div>
            </AdminCard>

            <AdminCard title="Interessi" description="Compaiono come etichette nella home.">
              <TagInput
                value={values.interests}
                onChange={(interests) => set('interests', interests)}
                label="Aggiungi un interesse"
                max={30}
              />
              {err('interests') ? (
                <p className="mt-2 text-xs text-destructive-text" role="alert">
                  {err('interests')}
                </p>
              ) : null}
            </AdminCard>
          </div>

          <AdminCard
            title="SEO e condivisione"
            description="Come appare il sito su Google e quando condividi il link."
          >
            <div className="grid gap-6 md:grid-cols-2">
              <div className="flex flex-col gap-5">
                <LTextField
                  label="Titolo pagina"
                  value={values.seo.title}
                  onChange={(title) => setSeo({ title })}
                  maxLength={80}
                  error={err('seo.title')}
                />
                <LTextField
                  label="Descrizione"
                  value={values.seo.description}
                  onChange={(description) => setSeo({ description })}
                  multiline
                  rows={4}
                  maxLength={200}
                  error={err('seo.description')}
                />
              </div>
              <OgImage
                imageKey={values.seo.ogImageKey}
                title={tr(values.seo.title, locale) || values.profile.name}
                onChange={(ogImageKey) => setSeo({ ogImageKey })}
              />
            </div>
          </AdminCard>
        </div>
      </main>
    </>
  )
}

// ------------------------------------------------------------------ portrait

function PortraitCard({
  portraitKey,
  onChange,
}: {
  portraitKey: string | null
  onChange: (key: string | null) => void
}) {
  const [busy, setBusy] = useState(false)

  const upload = async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setBusy(true)
    const result = await uploadFile('portrait', file)
    setBusy(false)
    if (!result.ok) return void toast.error(result.error)
    onChange(result.data.key)
    toast.success('Ritratto caricato')
  }

  return (
    <AdminCard
      title="Ritratto"
      description="Formato 4:5, almeno 1200 × 1500 px. Viene ritagliato automaticamente."
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-stretch">
        <div className="flex shrink-0 flex-col items-start gap-2">
          <div className="flex aspect-4/5 w-30 items-center justify-center overflow-hidden rounded-lg border bg-secondary">
            {portraitKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={mediaUrl(portraitKey)}
                alt="Ritratto attuale"
                className="size-full object-cover"
              />
            ) : (
              <User
                className="size-7 text-muted-foreground"
                role="img"
                aria-label="Nessun ritratto"
              />
            )}
          </div>
          {portraitKey ? (
            <ConfirmDelete
              title="Rimuovere il ritratto?"
              confirmLabel="Rimuovi"
              onConfirm={() => onChange(null)}
              trigger={
                <Button variant="ghost" className="h-9 px-2.5 text-destructive-text">
                  <Trash2 aria-hidden />
                  Rimuovi
                </Button>
              }
            />
          ) : null}
        </div>
        <Dropzone
          onFiles={upload}
          busy={busy}
          title={portraitKey ? 'Per sostituirla trascina qui la foto o' : 'Trascina qui la foto o'}
          className="flex-1"
        />
      </div>
    </AdminCard>
  )
}

// ------------------------------------------------------------------ stats

/** Bare input bound to the active edit-locale of an `LText` (for compact rows without a visible label). */
function LTextInput({
  value,
  onChange,
  label,
  maxLength,
  className,
}: {
  value: LText
  onChange: (value: LText) => void
  label: string
  maxLength: number
  className?: string
}) {
  const { locale } = useEditLocale()
  const current = (value as Record<string, string | undefined>)[locale] ?? ''
  return (
    <Input
      value={current}
      maxLength={maxLength}
      placeholder={locale === 'en' ? undefined : value.en}
      aria-label={`${label} (${locale.toUpperCase()})`}
      onChange={(e) => onChange({ ...value, [locale]: e.target.value })}
      className={cn('h-10', className)}
    />
  )
}

function StatRow({
  stat,
  handle,
  error,
  onChange,
  onDelete,
}: {
  stat: Stat
  handle: HandleProps
  error?: string
  onChange: (patch: Partial<Stat>) => void
  onDelete: () => void
}) {
  const name = stat.label.en || stat.value || 'numero chiave'
  return (
    <div className="px-3 py-3 sm:px-4">
      <div className="flex items-start gap-2">
        <DragHandle handle={handle} label={name} className="mt-1" />
        <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,1.6fr)]">
          <LTextInput
            label="Etichetta"
            value={stat.label}
            onChange={(label) => onChange({ label })}
            maxLength={60}
          />
          <Input
            value={stat.value}
            maxLength={40}
            aria-label="Valore"
            placeholder="2+ years"
            onChange={(e) => onChange({ value: e.target.value })}
            className="h-10 font-semibold"
          />
          <LTextInput
            label="Didascalia"
            value={stat.hint}
            onChange={(hint) => onChange({ hint })}
            maxLength={120}
          />
        </div>
        <ConfirmDelete
          title="Eliminare questo numero chiave?"
          onConfirm={onDelete}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="size-10 text-destructive-text"
              aria-label={`Elimina: ${name}`}
            >
              <Trash2 aria-hidden />
            </Button>
          }
        />
      </div>
      {error ? (
        <p className="mt-2 pl-10 text-xs text-destructive-text" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

// ------------------------------------------------------------------ CV

function CvSlot({
  lang,
  file,
  onChange,
}: {
  lang: CvLocale
  file: CvFile | null
  onChange: (file: CvFile | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const [busy, setBusy] = useState(false)
  const code = lang.toUpperCase()

  const upload = async (picked: File | undefined) => {
    if (!picked) return
    if (picked.type && picked.type !== 'application/pdf')
      return void toast.error('Il CV deve essere un file PDF.')
    setBusy(true)
    const result = await uploadFile('cv', picked)
    setBusy(false)
    if (!result.ok) return void toast.error(result.error)
    onChange({
      key: result.data.key,
      name: result.data.name || picked.name,
      size: result.data.size,
      uploadedAt: new Date().toISOString(),
    })
    toast.success(`CV ${code} caricato`)
  }

  const picker = (
    <input
      ref={input}
      id={id}
      type="file"
      accept="application/pdf"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={(e) => {
        void upload(e.target.files?.[0])
        e.target.value = ''
      }}
    />
  )

  if (!file) {
    return (
      <div>
        <Button
          variant="outline"
          className="h-9 border-dashed px-3"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Plus aria-hidden />
          {busy ? 'Caricamento…' : `Aggiungi versione ${code}`}
        </Button>
        {picker}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-destructive/10 text-destructive-text">
        <FileText className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-sm font-medium">
          <span className="truncate">{file.name}</span>
          <span className="shrink-0 rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {code}
          </span>
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {formatBytes(file.size)}
          {uploadDate(file.uploadedAt) ? ` · caricato il ${uploadDate(file.uploadedAt)}` : ''}
        </p>
      </div>
      <Button
        variant="outline"
        className="h-9 px-3"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        {busy ? 'Caricamento…' : 'Sostituisci'}
      </Button>
      <ConfirmDelete
        title={`Rimuovere il CV ${code}?`}
        confirmLabel="Rimuovi"
        onConfirm={() => onChange(null)}
        trigger={
          <Button
            variant="ghost"
            size="icon"
            className="size-9 text-destructive-text"
            aria-label={`Rimuovi il CV ${code}`}
          >
            <Trash2 aria-hidden />
          </Button>
        }
      />
      {picker}
    </div>
  )
}

// ------------------------------------------------------------------ OG image

function OgImage({
  imageKey,
  title,
  onChange,
}: {
  imageKey: string | null
  title: string
  onChange: (key: string | null) => void
}) {
  const [busy, setBusy] = useState(false)

  const upload = async (files: File[]) => {
    const file = files[0]
    if (!file) return
    setBusy(true)
    const result = await uploadFile('og', file)
    setBusy(false)
    if (!result.ok) return void toast.error(result.error)
    onChange(result.data.key)
    toast.success('Immagine di anteprima caricata')
  }

  return (
    <Field
      label="Immagine di condivisione"
      hint="1200 × 630 px. Compare quando il link viene condiviso."
    >
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="flex aspect-1200/630 items-center justify-center bg-secondary">
          {imageKey ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mediaUrl(imageKey)}
              alt="Anteprima dell’immagine di condivisione"
              className="size-full object-cover"
            />
          ) : (
            <span className="font-mono text-xs text-muted-foreground">
              Immagine anteprima · 1200×630
            </span>
          )}
        </div>
        <div className="border-t px-3.5 py-3">
          <p className="text-xs text-muted-foreground">{SITE_HOST}</p>
          <p className="mt-0.5 truncate text-sm font-semibold">{title || 'Titolo della pagina'}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <Dropzone
          onFiles={upload}
          busy={busy}
          compact
          title={imageKey ? 'Sostituisci: trascina qui o' : 'Trascina qui l’immagine o'}
          className="flex-1"
        />
        {imageKey ? (
          <ConfirmDelete
            title="Rimuovere l’immagine di condivisione?"
            confirmLabel="Rimuovi"
            onConfirm={() => onChange(null)}
            trigger={
              <Button variant="ghost" className="h-10 px-3 text-destructive-text sm:h-auto">
                <Trash2 aria-hidden />
                Rimuovi
              </Button>
            }
          />
        ) : null}
      </div>
    </Field>
  )
}
