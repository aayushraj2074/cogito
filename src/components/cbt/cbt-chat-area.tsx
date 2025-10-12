'use client';
import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, Loader2, Sparkles, User as UserIcon, PlusCircle } from 'lucide-react';
import { cbtChat, type CbtInput } from '@/ai/flows/cbt-flow';
import { useCollection, useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { addMessageToThread, createCbtThread } from '@/lib/data';
import { collection, query, orderBy } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import type { CbtMessage } from '@/lib/definitions';


type DisplayMessage = {
  role: 'user' | 'model';
  content: string;
  id: string;
};

interface CbtChatAreaProps {
  threadId: string | null;
  onNewThreadCreated: (threadId: string) => void;
}

export function CbtChatArea({ threadId, onNewThreadCreated }: CbtChatAreaProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { user } = useUser();
  const { firestore } = useFirebase();

  const messagesQuery = useMemoFirebase(() =>
    firestore && user && threadId
      ? query(
          collection(firestore, 'users', user.uid, 'cbtThreads', threadId, 'messages'),
          orderBy('createdAt', 'asc')
        )
      : null,
    [firestore, user, threadId]
  );
  
  const { data: messages, isLoading: isLoadingMessages } = useCollection<CbtMessage>(messagesQuery);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTo({
            top: scrollAreaRef.current.scrollHeight,
            behavior: 'smooth'
        });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleNewChat = () => {
    onNewThreadCreated(null as any);
  }

  const handleSend = async () => {
    if (input.trim() && user && firestore && !isLoading) {
      const userMessageContent = input;
      setInput('');
      setIsLoading(true);

      let currentThreadId = threadId;

      try {
        // If there's no thread, create one first
        if (!currentThreadId) {
            const newThreadRef = await createCbtThread(firestore, user.uid, userMessageContent);
            onNewThreadCreated(newThreadRef.id);
            currentThreadId = newThreadRef.id;
        }

        if (currentThreadId) {
            // Add user message to the database
            await addMessageToThread(firestore, user.uid, currentThreadId, { role: 'user', content: userMessageContent });

            // Prepare history for AI
            const historyForAI = (messages || []).map(m => ({
                role: m.role,
                content: [{ text: m.content }]
            }));

            // Call AI
            const responseText = await cbtChat({
                history: historyForAI,
                message: userMessageContent
            });

            // Add bot response to the database
            await addMessageToThread(firestore, user.uid, currentThreadId, { role: 'model', content: responseText });
        }

      } catch (error) {
        console.error("Failed to process chat message:", error);
        // Optionally add an error message to the UI
      } finally {
        setIsLoading(false);
      }
    }
  };

  if (isLoadingMessages) {
    return (
        <div className="h-full flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin" />
        </div>
    )
  }

  if (!threadId) {
    return (
        <div className="h-full flex flex-col items-center justify-center text-center">
            <Sparkles className="w-16 h-16 text-muted-foreground/50" />
            <h2 className="mt-4 text-xl font-semibold">CBT Assistant</h2>
            <p className="mt-2 text-muted-foreground">Start a new conversation to explore your thoughts.</p>
            <Button onClick={handleNewChat} className="mt-6">
                <PlusCircle className="mr-2" />
                Start New Chat
            </Button>
        </div>
    );
  }

  const displayMessages = (messages || []).map(m => ({...m, content: m.content || ''}));

  return (
    <Card className="h-full flex flex-col max-w-full mx-auto w-full">
      <CardContent className="flex-grow overflow-hidden pt-6">
        <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
          <div className="space-y-6">
            {displayMessages.map((message, index) => (
              <div key={message.id || index} className={cn('flex items-start gap-3', message.role === 'user' ? 'justify-end' : '')}>
                {message.role === 'model' && (
                  <Avatar className="w-8 h-8 border">
                    <AvatarFallback><Bot size={18}/></AvatarFallback>
                  </Avatar>
                )}
                <div className={cn(
                    'rounded-lg px-4 py-3 max-w-[85%] shadow-sm text-sm',
                    message.role === 'user' 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-secondary'
                )}>
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
                 {message.role === 'user' && (
                  <Avatar className="w-8 h-8 border">
                    <AvatarFallback><UserIcon size={18}/></AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
             {isLoading && (
                <div className="flex items-start gap-3">
                    <Avatar className="w-8 h-8 border">
                        <AvatarFallback><Bot size={18}/></AvatarFallback>
                    </Avatar>
                    <div className="rounded-lg px-4 py-3 max-w-[85%] bg-secondary flex items-center shadow-sm">
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground"/>
                    </div>
                </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
      <CardFooter>
        <div className="flex w-full items-center space-x-2">
          <Input 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type your thoughts here..."
            disabled={isLoading}
            className="flex-grow"
          />
          <Button onClick={handleSend} disabled={isLoading || !input.trim()} size="icon">
            <Send className="h-4 w-4" />
            <span className="sr-only">Send</span>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
