import { NextResponse } from 'next/server';
import { z } from 'zod';
import { findUserByEmail } from '@/lib/data';
import { comparePassword } from '@/lib/passwords';
import { signJwt } from '@/lib/auth';
import { cookies } from 'next/headers';

// TODO: Add rate limiting to this endpoint.

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validation = loginSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid input.', code: 'INVALID_INPUT', details: validation.error.flatten() }, { status: 422 });
    }

    const { email, password } = validation.data;

    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password.', code: 'INVALID_CREDENTIALS' }, { status: 401 });
    }

    const isPasswordValid = await comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Invalid email or password.', code: 'INVALID_CREDENTIALS' }, { status: 401 });
    }

    const token = signJwt(user.id);

    cookies().set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    const { passwordHash: _, ...userWithoutPassword } = user;
    
    return NextResponse.json({ user: userWithoutPassword });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'An unexpected error occurred.', code: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
  }
}
