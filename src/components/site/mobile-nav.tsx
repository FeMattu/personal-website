'use client'

import { Download, Menu } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Link } from '@/i18n/navigation'

/** Hamburger + right Sheet with the same links (below `md`). */
export function MobileNav({
  links,
  label,
  title,
  cv,
  cvLabel,
}: {
  links: { href: string; label: string }[]
  label: string
  title: string
  cv: { href: string; file: string } | null
  cvLabel: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="size-10 md:hidden" aria-label={label}>
          <Menu aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[280px] p-6">
        <SheetTitle className="text-sm text-muted-foreground">{title}</SheetTitle>
        <nav aria-label={title}>
          <ul className="mt-2 flex flex-col">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex h-11 items-center rounded-md px-2 text-base hover:bg-secondary"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {cv ? (
          <Button variant="outline" asChild className="mt-4 h-11">
            <a href={cv.href} download={cv.file}>
              <Download aria-hidden />
              {cvLabel}
            </a>
          </Button>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
