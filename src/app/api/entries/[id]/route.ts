import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth, AuthError } from '@/lib/auth';
import { findEntryById, updateEntry, deleteEntry } from '@/lib/data';

const partialEntrySchema = z.object({
  title: z.string().optional(),
  content: z.string().optional(),
  mood: z.number().int().min(1).max(10).optional(),
  tags: z.array(z.string()).optional(),
});

async function getEntry(id: string, userId: string) {
    const entry = await findEntryById(id);
    if (!entry) {
        return NextResponse.json({ error: 'Entry not found.', code: 'NOT_FOUND' }, { status: 404 });
    }
    if (entry.userId !== userId) {
        return NextResponse.json({ error: 'Forbidden.', code: 'FORBIDDEN' }, { status: 403 });
    }
    return entry;
}

export async function GET(request: Request, { params }: { params: { id: string } }) {
    try {
        const user = await requireAuth(request);
        const entry = await getEntry(params.id, user.id);
        if (entry instanceof NextResponse) return entry;
        return NextResponse.json(entry);
    } catch (error) {
        if (error instanceof AuthError) {
            return NextResponse.json({ error: error.message, code: 'UNAUTHENTICATED' }, { status: 401 });
        }
        return NextResponse.json({ error: 'An unexpected error occurred.', code: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
    try {
        const user = await requireAuth(request);
        const entry = await getEntry(params.id, user.id);
        if (entry instanceof NextResponse) return entry;
        
        const body = await request.json();
        const validation = partialEntrySchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input.', code: 'INVALID_INPUT', details: validation.error.flatten() }, { status: 422 });
        }

        const updated = await updateEntry(params.id, validation.data);
        return NextResponse.json(updated);
    } catch (error) {
        if (error instanceof AuthError) {
            return NextResponse.json({ error: error.message, code: 'UNAUTHENTICATED' }, { status: 401 });
        }
        return NextResponse.json({ error: 'An unexpected error occurred.', code: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
    try {
        const user = await requireAuth(request);
        const entry = await getEntry(params.id, user.id);
        if (entry instanceof NextResponse) return entry;

        await deleteEntry(params.id);
        return new NextResponse(null, { status: 204 });
    } catch (error) {
        if (error instanceof AuthError) {
            return NextResponse.json({ error: error.message, code: 'UNAUTHENTICATED' }, { status: 401 });
        }
        return NextResponse.json({ error: 'An unexpected error occurred.', code: 'INTERNAL_SERVER_ERROR' }, { status: 500 });
    }
}
