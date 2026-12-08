import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import '@/app/globals.css'

export const metadata: Metadata = {
  title: { default: 'Area admin', template: '%s · Area admin' },
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { themeColor: '#09090b', colorScheme: 'dark' }

/** Admin root (outside `/[locale]`, Italian UI): dark, Geist, toasts, tooltips. */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="it" className={`dark ${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
        <Toaster theme="dark" position="bottom-right" richColors closeButton />
      </body>
    </html>
  )
}
