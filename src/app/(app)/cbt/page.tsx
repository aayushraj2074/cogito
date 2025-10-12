'use client';
import { CbtSidebar } from '@/components/cbt/cbt-sidebar';
import { CbtChatArea } from '@/components/cbt/cbt-chat-area';
import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useUser } from '@/firebase';
import { useSearchParams, useRouter } from 'next/navigation';

export default function CbtPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const threadIdFromUrl = searchParams.get('thread');

  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(threadIdFromUrl);
  const { isUserLoading } = useUser();

  useEffect(() => {
    // Sync state with URL if they get out of sync
    if (threadIdFromUrl !== selectedThreadId) {
      setSelectedThreadId(threadIdFromUrl);
    }
  }, [threadIdFromUrl]);

  const handleSelectThread = (threadId: string | null) => {
    setSelectedThreadId(threadId);
    const newUrl = threadId ? `/cbt?thread=${threadId}` : '/cbt';
    router.push(newUrl, { scroll: false });
  };
  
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
        onSelectThread={handleSelectThread}
      />
      <main className="flex-1 h-full pl-4">
        <CbtChatArea
          key={selectedThreadId} // Force re-mount on thread change
          threadId={selectedThreadId}
          onNewThreadCreated={handleSelectThread}
        />
      </main>
    </div>
  );
}
