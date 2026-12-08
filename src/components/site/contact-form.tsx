'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition, type FormEvent } from 'react'
import { sendContactMessage, type ContactActionState } from '@/actions/contact'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

/** Optional contact form (Contact section, when enabled from the admin). */
export function ContactForm({ locale }: { locale: string }) {
  const t = useTranslations('contact')
  const [state, setState] = useState<ContactActionState>({ status: 'idle' })
  const [pending, startTransition] = useTransition()

  const errorOf = (field: string) => {
    if (state.status !== 'invalid') return undefined
    const key = state.fieldErrors[field]
    return key ? t(`validation.${key}` as 'validation.nameRequired') : undefined
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    startTransition(async () => {
      const result = await sendContactMessage(
        {
          name: String(data.get('name') ?? ''),
          email: String(data.get('email') ?? ''),
          message: String(data.get('message') ?? ''),
          website: String(data.get('website') ?? ''),
        },
        locale,
      )
      setState(result)
      if (result.status === 'success') form.reset()
    })
  }

  const field = (name: 'name' | 'email', type: string, autoComplete: string) => {
    const error = errorOf(name)
    return (
      <div className="space-y-2">
        <Label htmlFor={`contact-${name}`}>{t(name)}</Label>
        <Input
          id={`contact-${name}`}
          name={name}
          type={type}
          autoComplete={autoComplete}
          required
          className="h-11"
          aria-invalid={!!error}
          aria-describedby={error ? `contact-${name}-error` : undefined}
        />
        {error ? (
          <p id={`contact-${name}-error`} className="text-xs text-destructive-text">
            {error}
          </p>
        ) : null}
      </div>
    )
  }

  const messageError = errorOf('message')
  return (
    <form onSubmit={onSubmit} className="grid gap-5 md:grid-cols-2" noValidate>
      {field('name', 'text', 'name')}
      {field('email', 'email', 'email')}
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="contact-message">{t('message')}</Label>
        <Textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          aria-invalid={!!messageError}
          aria-describedby={messageError ? 'contact-message-error' : undefined}
        />
        {messageError ? (
          <p id="contact-message-error" className="text-xs text-destructive-text">
            {messageError}
          </p>
        ) : null}
      </div>
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <Button type="submit" disabled={pending} className="h-11 px-5 hover:bg-primary-hover">
          {pending ? t('sending') : t('send')}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {state.status === 'success'
            ? t('success')
            : state.status === 'error'
              ? state.reason === 'rate_limited'
                ? t('rateLimited')
                : t('error')
              : ''}
        </p>
      </div>
    </form>
  )
}
