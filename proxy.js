import { NextResponse } from 'next/server';

const COOKIE_NAME = 'kgn_session_token';
const PROTECTED_PREFIX = '/dashboard';
const AUTH_PATH = '/login';

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(COOKIE_NAME)?.value);

  if (pathname.startsWith(PROTECTED_PREFIX) && !hasSession) {
    return NextResponse.redirect(new URL(AUTH_PATH, request.url));
  }

  if (pathname === AUTH_PATH && hasSession) {
    return NextResponse.redirect(new URL('/dashboard/inventory', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/login'],
};
