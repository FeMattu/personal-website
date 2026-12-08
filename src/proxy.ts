import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'
import { routing } from './i18n/routing'

const intl = createMiddleware(routing)

const isAdminPath = (p: string) => p === '/admin' || p.startsWith('/admin/')
const isLoginPath = (p: string) => p === '/admin/login'

/**
 * Locale routing for the public site (`/` EN, `/it` IT). `/admin/**` and `/api/**` live outside `/[locale]`.
 * Admin pages only get an OPTIMISTIC cookie check here; the real session check runs in every admin page
 * (`requireAdmin`), server action (`assertAdmin`) and admin route handler.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (isAdminPath(pathname)) {
    if (isLoginPath(pathname)) return NextResponse.next()
    const hasSession =
      request.cookies.has('authjs.session-token') ||
      request.cookies.has('__Secure-authjs.session-token')
    if (!hasSession) {
      const url = new URL('/admin/login', request.url)
      url.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  return intl(request)
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}
