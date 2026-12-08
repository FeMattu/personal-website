'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { ActionResult } from '@/lib/action-result'

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'

export interface Autosave {
  status: SaveStatus
  savedAt: Date | null
  /** Field errors of the last failed save, keyed by zod path ("profile.name"). */
  errors: Record<string, string>
  /** Saves now if there are unsaved changes; resolves true when everything is saved. */
  flush: () => Promise<boolean>
}

/**
 * Draft autosave (§5.1): saves `value` 1.5 s after the last change, plus `flush()` for "Salva bozza" /
 * "Pubblica". The initial value counts as saved. Errors are toasted and exposed as field errors.
 */
export function useAutosave<T>(
  value: T,
  save: (value: T) => Promise<ActionResult<unknown>>,
  { delay = 1500, enabled = true }: { delay?: number; enabled?: boolean } = {},
): Autosave {
  const baseline = useRef(JSON.stringify(value))
  const latest = useRef(value)
  const saveRef = useRef(save)
  const running = useRef<Promise<boolean> | null>(null)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    latest.current = value
    saveRef.current = save
  })

  const flush = useCallback(async (): Promise<boolean> => {
    if (running.current) await running.current
    const snapshot = JSON.stringify(latest.current)
    if (snapshot === baseline.current) return true
    const job = (async () => {
      setStatus('saving')
      const result = await saveRef.current(latest.current)
      if (result.ok) {
        baseline.current = snapshot
        setErrors({})
        setSavedAt(new Date())
        setStatus(JSON.stringify(latest.current) === snapshot ? 'saved' : 'dirty')
        return true
      }
      setErrors(result.fieldErrors ?? {})
      setStatus('error')
      toast.error(result.error)
      return false
    })()
    running.current = job
    try {
      return await job
    } finally {
      running.current = null
    }
  }, [])

  const serialized = JSON.stringify(value)
  useEffect(() => {
    if (!enabled || serialized === baseline.current) return
    setStatus((s) => (s === 'saving' ? s : 'dirty'))
    const timer = setTimeout(() => void flush(), delay)
    return () => clearTimeout(timer)
  }, [serialized, enabled, delay, flush])

  // Warn before leaving with unsaved changes; on unmount (switching entry / photo) save what is pending.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (JSON.stringify(latest.current) !== baseline.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      if (JSON.stringify(latest.current) !== baseline.current) {
        void saveRef.current(latest.current).then((r) => {
          if (!r.ok) toast.error(r.error)
        })
      }
    }
  }, [])

  return { status, savedAt, errors, flush }
}

export { relativeTime } from '@/lib/admin/time'
