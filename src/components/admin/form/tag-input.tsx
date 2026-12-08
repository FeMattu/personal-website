'use client'

import { X } from 'lucide-react'
import { useId, useState, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

/** Removable chips + inline input: Enter or comma adds, Backspace on empty removes the last (§3.4). */
export function TagInput({
  value,
  onChange,
  placeholder = 'Aggiungi e premi Invio…',
  label,
  max = 40,
  className,
}: {
  value: string[]
  onChange: (value: string[]) => void
  placeholder?: string
  /** Accessible name of the text input when there is no visible <Label>. */
  label?: string
  max?: number
  className?: string
}) {
  const [draft, setDraft] = useState('')
  const id = useId()

  const add = (raw: string) => {
    const items = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (items.length === 0) return
    const next = [...value]
    for (const item of items) {
      if (!next.some((v) => v.toLowerCase() === item.toLowerCase()) && next.length < max)
        next.push(item.slice(0, 60))
    }
    onChange(next)
    setDraft('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(draft)
    } else if (e.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div
      className={cn(
        'flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border bg-transparent px-2 py-1.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
        className,
      )}
    >
      {value.map((item, i) => (
        <span
          key={`${item}-${i}`}
          className="inline-flex h-6 items-center gap-1 rounded-sm bg-secondary pr-1 pl-2 text-xs font-medium"
        >
          {item}
          <button
            type="button"
            onClick={() => onChange(value.filter((_, j) => j !== i))}
            className="inline-flex size-4 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
            aria-label={`Rimuovi ${item}`}
          >
            <X className="size-3" aria-hidden />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => add(draft)}
        placeholder={value.length < max ? placeholder : ''}
        aria-label={label ?? placeholder}
        className="h-7 min-w-[120px] flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  )
}
