'use client'

import { Plus, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { saveSite } from '@/actions/admin/site'
import { AdminCard, AdminPageTitle } from '@/components/admin/form/admin-card'
import { ConfirmDelete } from '@/components/admin/form/confirm-delete'
import { EditLocaleProvider, EditLocaleTabs, LTextField } from '@/components/admin/form/fields'
import { DragHandle, SortableList, type HandleProps } from '@/components/admin/form/sortable-list'
import { useAutosave } from '@/components/admin/shell/autosave'
import { DraftHeader } from '@/components/admin/shell/page-header'
import { PLATFORM_LABELS, SocialIcon } from '@/components/portfolio/social-icon'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  SOCIAL_PLATFORMS,
  type SiteContent,
  type Social,
  type SocialPlatform,
} from '@/lib/content/schema'

/** Slice of the site content edited by /admin/contacts (saved with `saveSite(…, 'contacts')`). */
export type ContactsValues = Pick<SiteContent, 'contacts' | 'socials' | 'contactSection'>

type ContactKey = keyof ContactsValues['contacts']
type ContactField = ContactsValues['contacts'][ContactKey]

const SOCIALS_MAX = 12

const CONTACT_ROWS: { key: ContactKey; label: string; type: string; placeholder: string }[] = [
  { key: 'email', label: 'Email pubblica', type: 'email', placeholder: 'nome@esempio.com' },
  { key: 'phone', label: 'Telefono', type: 'tel', placeholder: '+39 …' },
  { key: 'city', label: 'Città', type: 'text', placeholder: 'Pisa, Italy' },
]

/** First error whose zod path is `path` or below it (e.g. "contactSection.title" matches "contactSection.title.en"). */
function fieldError(errors: Record<string, string>, path: string): string | undefined {
  const hit = Object.keys(errors).find((k) => k === path || k.startsWith(`${path}.`))
  return hit ? errors[hit] : undefined
}

export function ContactsForm({ initial }: { initial: ContactsValues }) {
  return (
    <EditLocaleProvider>
      <ContactsEditor initial={initial} />
    </EditLocaleProvider>
  )
}

function ContactsEditor({ initial }: { initial: ContactsValues }) {
  const [values, setValues] = useState<ContactsValues>(initial)
  const autosave = useAutosave(values, (v) => saveSite(v, 'contacts'))
  const err = (path: string) => fieldError(autosave.errors, path)

  const setContact = (key: ContactKey, patch: Partial<ContactField>) =>
    setValues((prev) => ({
      ...prev,
      contacts: { ...prev.contacts, [key]: { ...prev.contacts[key], ...patch } },
    }))
  const setSocials = (socials: Social[]) => setValues((prev) => ({ ...prev, socials }))
  const setSocial = (id: string, patch: Partial<Social>) =>
    setValues((prev) => ({
      ...prev,
      socials: prev.socials.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  const setSection = (patch: Partial<ContactsValues['contactSection']>) =>
    setValues((prev) => ({ ...prev, contactSection: { ...prev.contactSection, ...patch } }))

  const addSocial = () =>
    setValues((prev) => {
      if (prev.socials.length >= SOCIALS_MAX) return prev
      const used = new Set(prev.socials.map((s) => s.platform))
      const platform: SocialPlatform = SOCIAL_PLATFORMS.find((p) => !used.has(p)) ?? 'website'
      return {
        ...prev,
        socials: [...prev.socials, { id: crypto.randomUUID(), platform, url: '', inHero: true }],
      }
    })

  const formId = useId()
  const ownerEmail = values.contacts.email.value.trim()

  return (
    <>
      <DraftHeader
        crumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Contatti e social' }]}
        autosave={autosave}
        preview="/"
      />
      <main className="mx-auto max-w-280 p-4 sm:p-7">
        <AdminPageTitle
          title="Contatti e social"
          description="Dove ti trovano clienti e recruiter. Scegli cosa mostrare pubblicamente."
          right={<EditLocaleTabs />}
        />

        <div className="flex flex-col gap-5">
          <AdminCard title="Recapiti" bodyClassName="p-0">
            <div className="divide-y">
              {CONTACT_ROWS.map(({ key, label, type, placeholder }) => (
                <ContactRow
                  key={key}
                  label={label}
                  type={type}
                  placeholder={placeholder}
                  field={values.contacts[key]}
                  error={err(`contacts.${key}`)}
                  onChange={(patch) => setContact(key, patch)}
                />
              ))}
            </div>
          </AdminCard>

          <AdminCard
            title="Profili social"
            description="Le icone sotto la hero e nel footer. Trascina per riordinare."
            bodyClassName="p-0"
            action={
              <Button
                variant="outline"
                className="h-9 px-3"
                onClick={addSocial}
                disabled={values.socials.length >= SOCIALS_MAX}
              >
                <Plus aria-hidden />
                Aggiungi profilo
              </Button>
            }
          >
            {values.socials.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                Nessun profilo social. Aggiungine uno per mostrarlo nella home.
              </p>
            ) : (
              <SortableList
                items={values.socials}
                onReorder={setSocials}
                className="divide-y"
                itemClassName="bg-card"
                renderItem={(social, handle, index) => (
                  <SocialRow
                    social={social}
                    handle={handle}
                    error={err(`socials.${index}`)}
                    onChange={(patch) => setSocial(social.id, patch)}
                    onDelete={() => setSocials(values.socials.filter((s) => s.id !== social.id))}
                  />
                )}
              />
            )}
          </AdminCard>

          <AdminCard title="Sezione «Contact» della home">
            <div className="grid gap-5 sm:grid-cols-2">
              <LTextField
                label="Titolo"
                value={values.contactSection.title}
                onChange={(title) => setSection({ title })}
                maxLength={80}
                error={err('contactSection.title')}
              />
              <LTextField
                label="Seconda riga (grigia)"
                value={values.contactSection.subtitle}
                onChange={(subtitle) => setSection({ subtitle })}
                maxLength={80}
                error={err('contactSection.subtitle')}
              />
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 rounded-lg border p-4">
              <div className="min-w-0">
                <Label htmlFor={formId} className="text-sm font-medium">
                  Modulo di contatto
                </Label>
                <p id={`${formId}-hint`} className="mt-1 text-xs text-muted-foreground">
                  Mostra un form al posto del solo link email.{' '}
                  {ownerEmail ? (
                    <>
                      I messaggi arrivano a <span className="text-foreground">{ownerEmail}</span>.
                    </>
                  ) : (
                    'Imposta l’email pubblica per ricevere i messaggi.'
                  )}
                </p>
              </div>
              <Switch
                id={formId}
                checked={values.contactSection.formEnabled}
                onCheckedChange={(formEnabled) => setSection({ formEnabled })}
                aria-describedby={`${formId}-hint`}
              />
            </div>
          </AdminCard>
        </div>
      </main>
    </>
  )
}

// ------------------------------------------------------------------ contact rows

function ContactRow({
  label,
  type,
  placeholder,
  field,
  error,
  onChange,
}: {
  label: string
  type: string
  placeholder: string
  field: ContactField
  error?: string
  onChange: (patch: Partial<ContactField>) => void
}) {
  const id = useId()
  return (
    <div className="space-y-2 px-5 py-4">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <div className="flex items-center gap-4">
        <Input
          id={id}
          type={type}
          value={field.value}
          maxLength={200}
          placeholder={placeholder}
          aria-invalid={!!error}
          onChange={(e) => onChange({ value: e.target.value })}
          className="h-10 flex-1"
        />
        <div className="flex shrink-0 items-center gap-3">
          <span aria-hidden className="w-16 text-right text-sm text-muted-foreground">
            {field.visible ? 'Visibile' : 'Nascosto'}
          </span>
          <Switch
            checked={field.visible}
            onCheckedChange={(visible) => onChange({ visible })}
            aria-label={`${label}: visibile sul sito`}
          />
        </div>
      </div>
      {error ? (
        <p className="text-xs text-destructive-text" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

// ------------------------------------------------------------------ social rows

function SocialRow({
  social,
  handle,
  error,
  onChange,
  onDelete,
}: {
  social: Social
  handle: HandleProps
  error?: string
  onChange: (patch: Partial<Social>) => void
  onDelete: () => void
}) {
  const heroId = useId()
  const name = PLATFORM_LABELS[social.platform]
  return (
    <div className="px-3 py-3 sm:px-4">
      <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap sm:gap-3">
        <DragHandle handle={handle} label={name} />
        <Select
          value={social.platform}
          onValueChange={(v) => onChange({ platform: v as SocialPlatform })}
        >
          <SelectTrigger aria-label="Piattaforma" className="h-10 w-40 data-[size=default]:h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SOCIAL_PLATFORMS.map((p) => (
              <SelectItem key={p} value={p}>
                <SocialIcon platform={p} className="size-3.5 text-muted-foreground" />
                {PLATFORM_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={social.url}
          maxLength={500}
          inputMode="url"
          placeholder={social.platform === 'email' ? 'mailto:nome@esempio.com' : 'https://…'}
          aria-label={`URL ${name}`}
          aria-invalid={!!error}
          onChange={(e) => onChange({ url: e.target.value })}
          className="h-10 min-w-50 flex-1 font-mono text-sm"
        />
        <div className="flex min-h-10 items-center gap-2 px-1">
          <Checkbox
            id={heroId}
            checked={social.inHero}
            onCheckedChange={(checked) => onChange({ inHero: checked === true })}
          />
          <Label
            htmlFor={heroId}
            className="text-sm font-normal whitespace-nowrap text-muted-foreground"
          >
            In hero
          </Label>
        </div>
        <ConfirmDelete
          title={`Eliminare il profilo ${name}?`}
          onConfirm={onDelete}
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="size-10 text-destructive-text"
              aria-label={`Elimina il profilo ${name}`}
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
