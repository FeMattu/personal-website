'use client'

import { Loader2, Upload } from 'lucide-react'
import { useId, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/avif'

/** Dashed drop area (§3.4): click or drop files. `busy` shows a spinner and blocks new files. */
export function Dropzone({
  onFiles,
  accept = IMAGE_ACCEPT,
  multiple = false,
  busy = false,
  title = 'Trascina qui il file o',
  browse = 'sfoglia',
  hint = 'JPG, PNG, WebP o AVIF',
  compact = false,
  className,
  children,
}: {
  onFiles: (files: File[]) => void
  accept?: string
  multiple?: boolean
  busy?: boolean
  title?: string
  browse?: string
  hint?: ReactNode
  compact?: boolean
  className?: string
  children?: ReactNode
}) {
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const [over, setOver] = useState(false)

  const take = (list: FileList | null) => {
    if (!list || busy) return
    const files = Array.from(list)
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1))
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    take(e.dataTransfer.files)
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cn(
        'flex items-center justify-center rounded-xl border border-dashed border-border-strong text-center transition-colors',
        compact ? 'gap-3 px-5 py-5' : 'flex-col gap-2 px-6 py-8',
        over && 'border-ring bg-brand-subtle',
        className,
      )}
    >
      {busy ? (
        <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
      ) : (
        <Upload className="size-5 text-muted-foreground" aria-hidden />
      )}
      <div className={cn('text-sm', compact && 'text-left')}>
        <p className="font-medium">
          {title}{' '}
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="text-brand-text underline-offset-2 hover:underline disabled:opacity-50"
          >
            {browse}
          </button>
        </p>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          take(e.target.files)
          e.target.value = ''
        }}
      />
    </div>
  )
}
