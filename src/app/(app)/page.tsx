'use client';

import Link from 'next/link';
import useSWR from 'swr';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Entry } from '@/lib/definitions';
import { Loader2, Plus, BookText, Smile, Meh, Frown } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

function MoodIcon({ mood }: { mood: number }) {
  if (mood > 7) return <Smile className="h-5 w-5 text-green-500" />;
  if (mood > 4) return <Meh className="h-5 w-5 text-yellow-500" />;
  return <Frown className="h-5 w-5 text-red-500" />;
}

export default function DashboardPage() {
  const { data: entries, error, isLoading } = useSWR<Entry[]>('/api/entries', fetcher);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">A quick glance at your recent thoughts.</p>
        </div>
        <div className="flex items-center space-x-2">
          <Link href="/diary">
            <Button className="bg-gradient-to-r from-primary to-accent text-primary-foreground">
              <Plus className="mr-2 h-4 w-4" />
              New Entry
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Entries</CardTitle>
          <CardDescription>Your last few diary entries.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          {error && <p className="text-destructive">Failed to load entries.</p>}
          {!isLoading && entries && (
            <div className="space-y-4">
              {entries.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed rounded-lg">
                  <BookText className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No entries yet</h3>
                  <p className="mt-1 text-sm text-gray-500">Get started by writing your first entry.</p>
                  <div className="mt-6">
                    <Link href="/diary">
                        <Button>
                            <Plus className="-ml-1 mr-2 h-5 w-5" />
                            New Entry
                        </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                entries.slice(0, 5).map((entry) => (
                  <Link href={`/diary?id=${entry.id}`} key={entry.id}>
                    <div className="flex items-center justify-between p-3 -mx-3 rounded-lg hover:bg-secondary transition-colors">
                      <div className="flex items-center gap-4">
                        <MoodIcon mood={entry.mood} />
                        <div>
                          <p className="font-semibold">{entry.title}</p>
                          <p className="text-sm text-muted-foreground truncate max-w-md">
                            {entry.content}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground whitespace-nowrap">
                        {formatDistanceToNow(new Date(entry.updatedAt), { addSuffix: true })}
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
