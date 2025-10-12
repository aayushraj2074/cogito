'use client';
import { CbtSidebar } from '@/components/cbt/cbt-sidebar';
import { CbtChatArea } from '@/components/cbt/cbt-chat-area';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useUser } from '@/firebase';

export default function CbtPage() {
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const { user, isUserLoading } = useUser();

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full -my-8 flex">
      <CbtSidebar
        selectedThreadId={selectedThreadId}
        onSelectThread={setSelectedThreadId}
      />
      <main className="flex-1 h-full pl-4">
        <CbtChatArea
          key={selectedThreadId} // Force re-mount on thread change
          threadId={selectedThreadId}
          onNewThreadCreated={setSelectedThreadId}
        />
      </main>
    </div>
  );
}
