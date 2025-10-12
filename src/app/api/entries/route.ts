import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth, AuthError } from '@/lib/auth';
import { findEntriesByUserId, createEntry } from '@/lib/data';

const entrySchema = z.object({
  title: z.string().optional(),
  content: z.string().min(1, 'Content cannot be empty'),
  mood: z.number().int().min(1).max(10).optional(),
  tags: z.array(z.string()).optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const entries = await findEntriesByUserId(user.id);
    return NextResponse.json(entries);
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message, code: 'UNAUTHENTICATED' }, { status: 401 });
    }
    console.error(error);
    return NextResponse.json({ error: 'An unexpected error occurred.', code: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const validation = entrySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid input.', code: 'INVALID_INPUT', details: validation.error.flatten() }, { status: 422 });
    }

    const { title = 'Untitled', content, mood = 5, tags = [] } = validation.data;
    
    const newEntry = await createEntry({
      userId: user.id,
      title,
      content,
      mood,
      tags,
    });

    return NextResponse.json(newEntry, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message, code: 'UNAUTHENTICATED' }, { status: 401 });
    }
    console.error(error);
    return NextResponse.json({ error: 'An unexpected error occurred.', code: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
  }
}
