'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState, useTransition } from 'react'
import { toast } from 'sonner'
import {
  createEntry,
  deleteEntry,
  reorderEntries,
  saveEntry,
  saveSkills,
} from '@/actions/admin/resume'
import { AdminPageTitle } from '@/components/admin/form/admin-card'
import { EditLocaleProvider } from '@/components/admin/form/fields'
import { useAutosave } from '@/components/admin/shell/autosave'
import {
  AdminPageHeader,
  DraftHeader,
  PreviewButton,
  PublishButton,
  SaveStatusText,
  type Crumb,
} from '@/components/admin/shell/page-header'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Entry, EntryKind, SkillGroup } from '@/lib/content/schema'
import { EntryEditor } from './entry-editor'
import { EntryList } from './entry-list'
import {
  TAB_KIND,
  entryTitle,
  mergeEntries,
  newEntry,
  parseTab,
  toEntryInput,
  toSkillsInput,
  type EntryTab,
  type ProjectOption,
  type ResumeTab,
} from './entry-model'
import { SkillsBoard } from './skills-board'

const CRUMBS: Crumb[] = [{ label: 'Admin', href: '/admin' }, { label: 'Esperienze e formazione' }]
const PREVIEW = '/'

type Errors = Record<string, string>

/**
 * /admin/resume (A4): tabs Esperienze / Formazione / Competenze. The tab and the selected entry live in
 * the URL (`?tab=…&id=…`) so other pages can deep-link. Each editor autosaves its own draft.
 */
export function ResumeBoard({
  entries: serverEntries,
  skillGroups,
  projects,
  initialTab,
  initialId,
}: {
  entries: Entry[]
  skillGroups: SkillGroup[]
  projects: ProjectOption[]
  initialTab: ResumeTab
  initialId: string | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [tab, setTab] = useState<ResumeTab>(initialTab)
  const [selectedId, setSelectedId] = useState<string | null>(initialId)
  const [entries, setEntries] = useState(serverEntries)
  const [source, setSource] = useState(serverEntries)
  // The skills board is the source of truth once loaded (new groups get client ids, see newSkillGroup).
  const [groups, setGroups] = useState(skillGroups)
  const [errors, setErrors] = useState<Errors>({})
  const [creating, startCreate] = useTransition()

  const kind = tab === 'skills' ? null : TAB_KIND[tab]
  const ofKind = (k: EntryKind) => entries.filter((e) => e.kind === k)
  const current = kind ? ofKind(kind) : []
  const selected = current.find((e) => e.id === selectedId) ?? current[0] ?? null

  // Every admin write re-renders the page with fresh data: adopt it, keeping the entry being edited.
  if (source !== serverEntries) {
    setSource(serverEntries)
    setEntries(mergeEntries(serverEntries, entries, selected?.id ?? null))
  }

  const syncUrl = (nextTab: ResumeTab, id: string | null) => {
    const params = new URLSearchParams({ tab: nextTab })
    if (id) params.set('id', id)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const selectEntry = (id: string | null) => {
    setSelectedId(id)
    setErrors({})
    syncUrl(tab, id)
  }

  const changeTab = (value: string) => {
    const next = parseTab(value)
    setTab(next)
    setSelectedId(null)
    setErrors({})
    syncUrl(next, null)
  }

  const patchEntry = (id: string, patch: Partial<Entry>) =>
    setEntries((list) => list.map((e) => (e.id === id ? { ...e, ...patch } : e)))

  const create = (k: EntryKind) =>
    startCreate(async () => {
      const result = await createEntry(k)
      if (!result.ok || !result.data) {
        toast.error(result.ok ? 'Creazione non riuscita. Riprova.' : result.error)
        return
      }
      const id = result.data
      setEntries((list) =>
        list.some((e) => e.id === id) ? list : [...list, newEntry(id, k, list.length)],
      )
      selectEntry(id)
      router.refresh()
    })

  const remove = async (entry: Entry) => {
    // Move the selection first, so the editor of the deleted entry saves (or drops) its draft before it goes.
    if (entry.id === selected?.id) {
      const neighbour = current.find((e) => e.id !== entry.id)
      selectEntry(neighbour?.id ?? null)
    }
    const result = await deleteEntry(entry.id, entryTitle(entry))
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setEntries((list) => list.filter((e) => e.id !== entry.id))
    toast.success('Voce eliminata')
  }

  const reorder = (k: EntryKind, next: Entry[]) => {
    setEntries((list) => [...list.filter((e) => e.kind !== k), ...next])
    void reorderEntries(next.map((e) => e.id)).then((result) => {
      if (!result.ok) {
        toast.error(result.error)
        router.refresh()
      }
    })
  }

  const header =
    tab === 'skills' ? (
      <SkillsHeader groups={groups} onErrors={setErrors} />
    ) : selected ? (
      <EntryHeader key={selected.id} entry={selected} onErrors={setErrors} />
    ) : (
      <AdminPageHeader
        crumbs={CRUMBS}
        status={<SaveStatusText />}
        actions={
          <>
            <PreviewButton path={PREVIEW} />
            <PublishButton />
          </>
        }
      />
    )

  const entriesPanel = (k: EntryKind) => (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
      <EntryList
        entries={ofKind(k)}
        selectedId={selected?.id ?? null}
        creating={creating}
        onSelect={selectEntry}
        onCreate={() => create(k)}
        onDelete={remove}
        onReorder={(next) => reorder(k, next)}
      />
      {selected ? (
        <EntryEditor
          key={selected.id}
          entry={selected}
          projects={projects}
          errors={errors}
          onPatch={(patch) => patchEntry(selected.id, patch)}
        />
      ) : (
        <div className="rounded-xl border border-dashed px-6 py-16 text-center text-sm text-muted-foreground">
          Seleziona una voce dall’elenco o aggiungine una nuova.
        </div>
      )}
    </div>
  )

  const count = (t: ResumeTab) => (t === 'skills' ? groups.length : ofKind(TAB_KIND[t]).length)
  const tabLabels: Record<ResumeTab, string> = {
    experience: 'Esperienze',
    education: 'Formazione',
    skills: 'Competenze',
  }

  return (
    <EditLocaleProvider>
      {header}
      <main className="mx-auto max-w-[1120px] p-4 sm:p-7">
        <Tabs value={tab} onValueChange={changeTab} className="gap-0">
          <AdminPageTitle
            title="Curriculum"
            description="Ogni voce si apre nel pannello di dettaglio del sito."
            right={
              <TabsList
                aria-label="Sezioni del curriculum"
                className="h-10 group-data-horizontal/tabs:h-10"
              >
                {(Object.keys(tabLabels) as ResumeTab[]).map((t) => (
                  <TabsTrigger key={t} value={t} className="px-3.5">
                    {tabLabels[t]}
                    <span className="text-muted-foreground tabular-nums">{count(t)}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            }
          />
          {(['experience', 'education'] satisfies EntryTab[]).map((t) => (
            <TabsContent key={t} value={t}>
              {entriesPanel(TAB_KIND[t])}
            </TabsContent>
          ))}
          <TabsContent value="skills">
            <SkillsBoard groups={groups} errors={errors} onChange={setGroups} />
          </TabsContent>
        </Tabs>
      </main>
    </EditLocaleProvider>
  )
}

/** Saves any pending draft when the editor goes away (entry switch, tab switch, navigation). */
function useFlushOnUnmount(flush: () => Promise<boolean>) {
  useEffect(() => () => void flush(), [flush])
}

/** Autosave of one entry (mounted with `key={entry.id}`) + the page header that shows its status. */
function EntryHeader({ entry, onErrors }: { entry: Entry; onErrors: (errors: Errors) => void }) {
  const save = useCallback(
    (input: ReturnType<typeof toEntryInput>) => saveEntry(entry.id, input),
    [entry.id],
  )
  const autosave = useAutosave(toEntryInput(entry), save)
  useFlushOnUnmount(autosave.flush)
  useEffect(() => onErrors(autosave.errors), [autosave.errors, onErrors])
  return <DraftHeader crumbs={CRUMBS} autosave={autosave} preview={PREVIEW} />
}

/** Autosave of the whole skills board + the page header. */
function SkillsHeader({
  groups,
  onErrors,
}: {
  groups: SkillGroup[]
  onErrors: (errors: Errors) => void
}) {
  const autosave = useAutosave(toSkillsInput(groups), saveSkills)
  useFlushOnUnmount(autosave.flush)
  useEffect(() => onErrors(autosave.errors), [autosave.errors, onErrors])
  return <DraftHeader crumbs={CRUMBS} autosave={autosave} preview={PREVIEW} />
}
