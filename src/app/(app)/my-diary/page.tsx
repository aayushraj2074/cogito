'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Entry } from '@/lib/definitions';
import { useCollection, useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Loader2, Smile, Meh, Frown, BookText, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Timestamp } from 'firebase/firestore';
import { format } from 'date-fns';

function toDate(dateValue: string | Timestamp | Date | undefined): Date | null {
  if (!dateValue) return null;
  if (dateValue instanceof Timestamp) {
    return dateValue.toDate();
  }
  if (typeof dateValue === 'string') {
    try {
      const parsed = new Date(dateValue);
      if (!isNaN(parsed.getTime())) {
        return parsed;
      }
    } catch (e) {
      return null;
    }
  }
  if (dateValue instanceof Date) {
    return dateValue;
  }
  return null;
}

function MoodIcon({ mood }: { mood: number }) {
  const score = mood || 5; // Default to neutral if mood is not present
  if (score > 7) return <Smile className="h-5 w-5 text-green-500" />;
  if (score > 4) return <Meh className="h-5 w-5 text-yellow-500" />;
  return <Frown className="h-5 w-5 text-red-500" />;
}

const ENTRIES_PER_PAGE = 9;

function EntryCard({ entry }: { entry: Entry }) {
    const entryDate = toDate(entry.createdAt);
    return (
        <Link href={`/diary?id=${entry.id}`} className="block h-full">
            <Card className="flex flex-col h-full hover:border-primary transition-colors">
                <CardHeader>
                    <div className="flex items-start justify-between">
                        <CardTitle className="text-xl font-bold truncate">{entry.title}</CardTitle>
                        <MoodIcon mood={entry.mood} />
                    </div>
                    <CardDescription>
                         {entryDate ? format(entryDate, "MMMM d, yyyy 'at' h:mm a") : 'No date'}
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow">
                    <p className="text-muted-foreground line-clamp-3">
                        {entry.content}
                    </p>
                    {entry.tags && entry.tags.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {entry.tags.map(tag => (
                                <Badge key={tag} variant="secondary">{tag}</Badge>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </Link>
    );
}

export default function MyDiaryPage() {
    const { user } = useUser();
    const { firestore } = useFirebase();
    const [currentPage, setCurrentPage] = useState(1);

    const entriesQuery = useMemoFirebase(() => 
        firestore && user ? query(collection(firestore, 'users', user.uid, 'entries'), orderBy('createdAt', 'desc')) : null,
    [firestore, user]);

    const { data: entries, error, isLoading } = useCollection<Entry>(entriesQuery);

    const totalPages = entries ? Math.ceil(entries.length / ENTRIES_PER_PAGE) : 0;
    const paginatedEntries = entries?.slice(
        (currentPage - 1) * ENTRIES_PER_PAGE,
        currentPage * ENTRIES_PER_PAGE
    );

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-full">
                <Loader2 className="h-16 w-16 animate-spin text-primary" />
            </div>
        );
    }
    if (error) return <div className="text-destructive">Failed to load entries. Please check your connection and permissions.</div>;

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold tracking-tight">My Diary</h1>
                <Link href="/diary">
                    <Button className="bg-gradient-to-r from-primary to-accent text-primary-foreground">
                        <Plus className="mr-2 h-4 w-4" />
                        Add Entry
                    </Button>
                </Link>
            </div>
            
            {!entries || entries.length === 0 ? (
                <div className="text-center py-20 border-2 border-dashed rounded-lg">
                    <BookText className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No entries yet</h3>
                    <div className="mt-1 text-sm text-gray-500">Your journal entries will appear here once you add them.</div>
                    <div className="mt-6">
                        <Link href="/diary">
                            <Button>New Entry</Button>
                        </Link>
                    </div>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {paginatedEntries?.map(entry => (
                            <EntryCard key={entry.id} entry={entry} />
                        ))}
                    </div>
                    {totalPages > 1 && (
                        <div className="flex justify-center items-center gap-4">
                            <Button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                variant="outline"
                            >
                                Previous
                            </Button>
                            <span className="text-sm text-muted-foreground">
                                Page {currentPage} of {totalPages}
                            </span>
                            <Button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                variant="outline"
                            >
                                Next
                            </Button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
