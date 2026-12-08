import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const VARIANTS = {
  brand: 'border-brand-subtle-border bg-brand-subtle text-brand-subtle-text',
  success: 'border-transparent bg-success-subtle text-success-text',
  warning: 'border-transparent bg-warning-subtle text-warning-text',
  outline: 'border-border bg-transparent text-subtle',
  secondary: 'border-transparent bg-secondary text-foreground',
} as const

export type TagVariant = keyof typeof VARIANTS

/** Status / tag badge of the design system (§3.1): 6px radius, 12px text. */
export function Tag({
  variant = 'outline',
  className,
  ...props
}: ComponentProps<'span'> & { variant?: TagVariant }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1 rounded-sm border px-2 text-xs font-medium whitespace-nowrap',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  )
}
