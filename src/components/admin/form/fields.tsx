'use client'

import { createContext, useContext, useId, useState, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { locales, type Locale } from '@/i18n/config'
import type { LText } from '@/lib/i18n/text'
import { cn } from '@/lib/utils'

/** Label + control + hint / error / counter. Pass the control's id as `htmlFor`. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  counter,
  className,
  children,
}: {
  label: ReactNode
  htmlFor?: string
  hint?: ReactNode
  error?: string
  counter?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </Label>
        {counter ? (
          <span className="text-xs text-muted-foreground tabular-nums">{counter}</span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p className="text-xs text-destructive-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

/** Plain text input wired to a `Field`. */
export function TextField({
  label,
  value,
  onChange,
  hint,
  error,
  placeholder,
  mono,
  type = 'text',
  className,
  inputClassName,
}: {
  label: ReactNode
  value: string
  onChange: (value: string) => void
  hint?: ReactNode
  error?: string
  placeholder?: string
  mono?: boolean
  type?: string
  className?: string
  inputClassName?: string
}) {
  const id = useId()
  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} className={className}>
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        aria-invalid={!!error}
        onChange={(e) => onChange(e.target.value)}
        className={cn('h-10', mono && 'font-mono text-sm', inputClassName)}
      />
    </Field>
  )
}

// ------------------------------------------------------------------ edit language (EN / IT)

const EditLocaleContext = createContext<{ locale: Locale; setLocale: (l: Locale) => void }>({
  locale: 'en',
  setLocale: () => {},
})

/** Page-level language for translatable fields (design: "English | Italiano" tabs top right). */
export function EditLocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('en')
  return (
    <EditLocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </EditLocaleContext.Provider>
  )
}

export const useEditLocale = () => useContext(EditLocaleContext)

const LOCALE_LABELS: Record<Locale, string> = { en: 'English', it: 'Italiano' }

export function EditLocaleTabs({ className }: { className?: string }) {
  const { locale, setLocale } = useEditLocale()
  return (
    <Tabs value={locale} onValueChange={(v) => setLocale(v as Locale)} className={className}>
      <TabsList aria-label="Lingua dei contenuti" className="h-10 group-data-horizontal/tabs:h-10">
        {locales.map((l) => (
          <TabsTrigger key={l} value={l} className="px-3.5">
            {LOCALE_LABELS[l]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

/**
 * Edits the active edit-locale of an `LText`. In IT the EN text is the placeholder (empty IT falls back to EN).
 */
export function LTextField({
  label,
  value,
  onChange,
  multiline,
  rows = 4,
  maxLength,
  hint,
  error,
  className,
}: {
  label: ReactNode
  value: LText
  onChange: (value: LText) => void
  multiline?: boolean
  rows?: number
  maxLength?: number
  hint?: ReactNode
  error?: string
  className?: string
}) {
  const id = useId()
  const { locale } = useEditLocale()
  const current = (value as Record<string, string | undefined>)[locale] ?? ''
  const placeholder = locale === 'en' ? undefined : value.en
  const set = (text: string) => onChange({ ...value, [locale]: text })
  const counter = maxLength ? `${current.length} / ${maxLength}` : undefined
  return (
    <Field
      label={
        <>
          {label}
          <span className="ml-1.5 font-mono text-[10px] text-muted-foreground uppercase">
            {locale}
          </span>
        </>
      }
      htmlFor={id}
      hint={hint ?? (locale !== 'en' ? 'Se vuoto, il sito mostra il testo inglese.' : undefined)}
      error={error}
      counter={counter}
      className={className}
    >
      {multiline ? (
        <Textarea
          id={id}
          value={current}
          rows={rows}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={!!error}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          value={current}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={!!error}
          onChange={(e) => set(e.target.value)}
          className="h-10"
        />
      )}
    </Field>
  )
}
