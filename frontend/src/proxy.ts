import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authCookie = request.cookies.get('broaster_auth');
  const isAuthenticated = authCookie?.value === '1';

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname.includes('.')
  ) return NextResponse.next();

  if (pathname === '/dashboard') {
    return NextResponse.redirect(new URL(isAuthenticated ? '/' : '/login', request.url));
  }

  const authOnlyRoute = pathname === '/login';
  const publicAuthRoute =
    pathname === '/registro' ||
    pathname.startsWith('/registro/') ||
    pathname.startsWith('/recuperar-password');

  if (!isAuthenticated && !authOnlyRoute && !publicAuthRoute) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (isAuthenticated && authOnlyRoute) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
