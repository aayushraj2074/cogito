import { NextResponse, type NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  const isAuthPage = pathname.startsWith('/auth');
  const isApiRoute = pathname.startsWith('/api');
  const isPublicAsset = /\.(.*)$/.test(pathname);

  // Allow API routes and public assets to pass through
  if (isApiRoute || isPublicAsset || pathname === '/api-docs') {
    return NextResponse.next();
  }

  if (isAuthPage) {
    if (token) {
      // If user is logged in, redirect from auth pages to dashboard
      return NextResponse.redirect(new URL('/', request.url));
    }
    // If not logged in, allow access to auth pages
    return NextResponse.next();
  }

  // For all other pages (protected routes)
  if (!token) {
    // If not logged in, redirect to login page
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }
  
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static files and meta-files
  matcher: '/((?!_next/static|_next/image|favicon.ico).*)',
};
