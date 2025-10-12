import { NextResponse, type NextRequest } from 'next/server';
import { verifyJwt } from './lib/auth'; // We'll keep verify for now but logic changes

// This middleware is now much simpler. It just distinguishes between
// auth pages and the rest of the app. The actual auth state checking
// is now done on the client-side in ProtectedLayout.tsx using Firebase's SDK.

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('firebase-auth-token-cookie-name')?.value; // Example, real token managed by Firebase SDK httpOnly

  const isAuthPage = pathname.startsWith('/auth');
  const isApiDocs = pathname === '/api-docs';
  const isPublicAsset = /\.(.*)$/.test(pathname) || pathname.startsWith('/_next');

  // Allow public assets and API docs to pass through
  if (isPublicAsset || isApiDocs) {
    return NextResponse.next();
  }

  // If the user is on an auth page, let them proceed.
  // If they are already logged in, the client-side layout will redirect them.
  if (isAuthPage) {
    return NextResponse.next();
  }
  
  // For protected routes, we rely on the client to handle redirection if not authenticated.
  // The server just lets the request go through to the page.
  // The ProtectedLayout component will then check for a user and redirect if necessary.
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static files and meta-files that don't need auth checks.
  matcher: '/((?!_next/static|_next/image|favicon.ico|api/).*)',
};
