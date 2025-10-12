'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCollection, useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { Loader2, PlusCircle, MessageSquare, Trash2, Edit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CbtThread } from '@/lib/definitions';
import { formatDistanceToNow } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface CbtSidebarProps {
  selectedThreadId: string | null;
  onSelectThread: (id: string | null) => void;
}

export function CbtSidebar({ selectedThreadId, onSelectThread }: CbtSidebarProps) {
  const { user } = useUser();
  const { firestore } = useFirebase();

  const threadsQuery = useMemoFirebase(() =>
    firestore && user
      ? query(collection(firestore, 'users', user.uid, 'cbtThreads'), orderBy('updatedAt', 'desc'))
      : null,
    [firestore, user]
  );

  const { data: threads, isLoading } = useCollection<CbtThread>(threadsQuery);

  const handleNewChat = () => {
    onSelectThread(null);
  };
  
  const handleDelete = async (e: React.MouseEvent, threadId: string) => {
    e.stopPropagation(); // Prevent the thread from being selected
    if (!user || !firestore) return;
    
    // Note: This does not delete subcollections in the client.
    // A cloud function would be needed for full cleanup.
    // For now, we just delete the thread doc.
    await deleteDoc(doc(firestore, 'users', user.uid, 'cbtThreads', threadId));

    if(selectedThreadId === threadId) {
        onSelectThread(null);
    }
  };

  return (
    <aside className="w-80 h-full border-r pr-4 flex flex-col shrink-0">
      <div className="p-2">
        <Button onClick={handleNewChat} className="w-full">
          <PlusCircle className="mr-2" />
          New Chat
        </Button>
      </div>
      <div className="flex-grow overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : (
          <nav className="p-2 space-y-1">
            {threads?.map((thread) => (
              <div key={thread.id} className="group relative">
                <button
                  onClick={() => onSelectThread(thread.id)}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 truncate',
                    selectedThreadId === thread.id
                      ? 'bg-secondary font-semibold'
                      : 'hover:bg-secondary/80'
                  )}
                >
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span className="flex-1 truncate">{thread.title}</span>
                </button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 opacity-0 group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
                        <Trash2 className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete this chat thread. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={(e) => handleDelete(e, thread.id)} className="bg-destructive hover:bg-destructive/90">
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ))}
          </nav>
        )}
      </div>
    </aside>
  );
}
