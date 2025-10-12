import { NextResponse } from 'next/server';
import { requireAuth, AuthError } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    return NextResponse.json({ user });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message, code: 'UNAUTHENTICATED' }, { status: 401 });
    }
    console.error(error);
    return NextResponse.json({ error: 'An unexpected error occurred.', code: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
  }
}
