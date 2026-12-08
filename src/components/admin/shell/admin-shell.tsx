'use client'

import {
  BriefcaseBusiness,
  Camera,
  ExternalLink,
  Folder,
  LayoutGrid,
  LogOut,
  Mail,
  User,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { logout } from '@/actions/auth'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  count?: number
}

interface ShellInfo {
  pendingCount: number
  openNav: () => void
}

const ShellContext = createContext<ShellInfo>({ pendingCount: 0, openNav: () => {} })
export const useShell = () => useContext(ShellContext)

/** Admin layout (§5.2): 256px sidebar (left Sheet on mobile) + main column (max 1120px, p-7). */
export function AdminShell({
  counts,
  user,
  pendingCount,
  children,
}: {
  counts: { projects: number; photos: number }
  user: { name: string; initials: string }
  pendingCount: number
  children: ReactNode
}) {
  const [navOpen, setNavOpen] = useState(false)
  const groups: { title?: string; items: NavItem[] }[] = [
    { items: [{ href: '/admin', label: 'Panoramica', icon: LayoutGrid }] },
    {
      title: 'Contenuti',
      items: [
        { href: '/admin/profile', label: 'Profilo e info', icon: User },
        { href: '/admin/contacts', label: 'Contatti e social', icon: Mail },
        { href: '/admin/resume', label: 'Esperienze e formazione', icon: BriefcaseBusiness },
      ],
    },
    {
      title: 'Portfolio',
      items: [
        { href: '/admin/projects', label: 'Progetti', icon: Folder, count: counts.projects },
        { href: '/admin/photos', label: 'Fotografia', icon: Camera, count: counts.photos },
      ],
    },
  ]
  const sidebar = <Sidebar groups={groups} user={user} onNavigate={() => setNavOpen(false)} />

  return (
    <ShellContext.Provider value={{ pendingCount, openNav: () => setNavOpen(true) }}>
      <div className="min-h-dvh lg:pl-64">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r bg-sidebar lg:block">
          {sidebar}
        </aside>
        <Sheet open={navOpen} onOpenChange={setNavOpen}>
          <SheetContent side="left" className="w-64 p-0 data-[side=left]:sm:max-w-64">
            <SheetTitle className="sr-only">Menu dell’area admin</SheetTitle>
            {sidebar}
          </SheetContent>
        </Sheet>
        <div className="min-w-0">{children}</div>
      </div>
    </ShellContext.Provider>
  )
}

function Sidebar({
  groups,
  user,
  onNavigate,
}: {
  groups: { title?: string; items: NavItem[] }[]
  user: { name: string; initials: string }
  onNavigate: () => void
}) {
  const pathname = usePathname()
  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
  return (
    <div className="flex h-full flex-col p-3">
      <Link
        href="/admin"
        onClick={onNavigate}
        className="mb-4 flex items-center gap-2.5 rounded-lg px-2 py-2"
      >
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
          {user.initials}
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-semibold">Portfolio</span>
          <span className="block text-xs text-muted-foreground">Area admin</span>
        </span>
      </Link>
      <nav aria-label="Area admin" className="flex-1 space-y-5 overflow-y-auto">
        {groups.map((g, i) => (
          <div key={g.title ?? i}>
            {g.title ? (
              <p className="mb-1.5 px-3 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {g.title}
              </p>
            ) : null}
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const active = isActive(item.href)
                const Icon = item.icon
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors',
                        active
                          ? 'bg-secondary text-foreground'
                          : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground',
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.count !== undefined ? (
                        <span className="rounded-sm bg-brand-subtle px-1.5 py-0.5 font-mono text-[11px] text-brand-subtle-text">
                          {item.count}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-2 pt-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
        >
          <ExternalLink className="size-4" aria-hidden />
          Vedi il sito
        </a>
        <div className="flex items-center gap-3 border-t px-2 pt-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
            {user.initials}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-sm font-medium">{user.name}</span>
            <span className="block text-xs text-muted-foreground">Proprietario</span>
          </span>
          <form action={logout}>
            <button
              type="submit"
              aria-label="Esci"
              className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
