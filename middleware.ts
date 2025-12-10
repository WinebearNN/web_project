import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')
  const path = request.nextUrl.pathname

  // Публичные маршруты
  if (path === '/login' || path === '/api/auth/login' || path === '/api/auth/register') {
    return NextResponse.next()
  }

  // Защищенные маршруты требуют авторизации
  if (!token && (path.startsWith('/webview') || path.startsWith('/backoffice'))) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}

