import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST() {
  try {
    cookies().set('token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: -1, // Expire the cookie immediately
    });

    return NextResponse.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'An unexpected error occurred.', code: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
  }
}
