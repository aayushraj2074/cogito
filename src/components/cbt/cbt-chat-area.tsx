'use client';
import { useState, useRef, useEffect, useOptimistic, useTransition } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, Loader2, Sparkles, User as UserIcon } from 'lucide-react';
import { cbtChat } from '@/ai/flows/cbt-flow';
import { useCollection, useDoc, useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { addMessageToThread, createCbtThread } from '@/lib/data';
import { collection, doc, query, orderBy } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import type { CbtMessage, CbtThread } from '@/lib/definitions';


type DisplayMessage = {
  role: 'user' | 'model';
  content: string;
  id: string;
  isOptimistic?: boolean;
};

interface CbtChatAreaProps {
  threadId: string | null;
  onNewThreadCreated: (threadId: string | null) => void;
}

const DaisyIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-yellow-400">
        <circle cx="12" cy="12" r="2.5" fill="hsl(48, 95%, 50%)" stroke="hsl(48, 95%, 40%)" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="M4.93 4.93l1.41 1.41" />
        <path d="M17.66 17.66l1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="M6.34 17.66l-1.41-1.41" />
        <path d="M19.07 4.93l-1.41 1.41" />
        <path d="M12 5.5A6.5 6.5 0 0 0 5.5 12" transform="rotate(15 12 12)" />
        <path d="M5.5 12A6.5 6.5 0 0 0 12 18.5" transform="rotate(15 12 12)" />
        <path d="M12 18.5A6.5 6.5 0 0 0 18.5 12" transform="rotate(15 12 12)" />
        <path d="M18.5 12A6.5 6.5 0 0 0 12 5.5" transform="rotate(15 12 12)" />
    </svg>
)

const TypingIndicator = () => (
    <div className="flex items-center space-x-1">
        <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]"></span>
        <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]"></span>
        <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></span>
    </div>
);


export function CbtChatArea({ threadId, onNewThreadCreated }: CbtChatAreaProps) {
  const [input, setInput] = useState('');
  const [isAiResponding, setIsAiResponding] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const { user } = useUser();
  const { firestore } = useFirebase();
  const [isNewChat, setIsNewChat] = useState(threadId === null);
  const [isPending, startTransition] = useTransition();

  const threadRef = useMemoFirebase(
    () => (firestore && user && threadId ? doc(firestore, 'users', user.uid, 'cbtThreads', threadId) : null),
    [firestore, user, threadId]
  );
  const { data: currentThread } = useDoc<CbtThread>(threadRef);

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
  const [optimisticMessages, setOptimisticMessages] = useOptimistic<DisplayMessage[], DisplayMessage>(
      messages?.map(m => ({ ...m, content: m.content || '' })) ?? [],
      (state, newMessage) => [...state, newMessage]
  );

  useEffect(() => {
    setIsNewChat(threadId === null);
  }, [threadId]);

  const scrollToBottom = () => {
    if (viewportRef.current) {
        viewportRef.current.scrollTo({
            top: viewportRef.current.scrollHeight,
            behavior: 'smooth'
        });
    }
  };

  useEffect(() => {
    setTimeout(() => scrollToBottom(), 100);
  }, [optimisticMessages, isAiResponding]);

  const handleSend = async () => {
    if (input.trim() && user && firestore && !isAiResponding) {
      const userMessageContent = input;
      setInput('');
      
      startTransition(() => {
        setOptimisticMessages({
            role: 'user',
            content: userMessageContent,
            id: `optimistic-user-${Date.now()}`,
            isOptimistic: true,
        });
      });
      
      setIsAiResponding(true);
      let currentThreadId = threadId;

      try {
        if (!currentThreadId) {
            const newThreadRef = await createCbtThread(firestore, user.uid, userMessageContent);
            onNewThreadCreated(newThreadRef.id);
            currentThreadId = newThreadRef.id;
        }

        if (currentThreadId) {
            await addMessageToThread(firestore, user.uid, currentThreadId, { role: 'user', content: userMessageContent });

            // Construct the history, including the new user message
            const baseHistory = (messages || []).map(m => ({
                role: m.role,
                content: [{ text: m.content }]
            }));
            
            // The history for the AI now includes the previous messages
            const historyForAI = [
                ...baseHistory
            ];
            
            const responseText = await cbtChat({
                history: historyForAI,
                message: userMessageContent // The new message is the prompt
            });
            
            await addMessageToThread(firestore, user.uid, currentThreadId, { role: 'model', content: responseText });
        }

      } catch (error) {
        console.error("Failed to process chat message:", error);
      } finally {
        setIsAiResponding(false);
      }
    }
  };

  if (isNewChat && !optimisticMessages.length) {
     return (
        <Card className="h-[600px] flex flex-col max-w-full mx-auto w-full">
            <CardContent className="flex-grow pt-6 flex flex-col items-center justify-center text-center">
                 <Sparkles className="w-16 h-16 text-muted-foreground/50" />
                <h2 className="mt-4 text-xl font-semibold">Start a new chat with Daisy</h2>
                <p className="mt-2 text-muted-foreground">Ask anything or start by sharing what's on your mind.</p>
            </CardContent>
            <CardFooter>
                <div className="flex w-full items-center space-x-2">
                <Input 
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Type your thoughts here to start..."
                    disabled={isAiResponding}
                    className="flex-grow"
                    autoFocus
                />
                <Button onClick={handleSend} disabled={isAiResponding || !input.trim()}>
                    <Send className="h-4 w-4" />
                    <span className="sr-only">Send</span>
                </Button>
                </div>
            </CardFooter>
        </Card>
    );
  }

  return (
    <Card className="h-[600px] flex flex-col max-w-full mx-auto w-full">
       <CardHeader className="border-b">
        <div className="flex items-center gap-3">
          <Avatar className="w-10 h-10 border">
            <AvatarFallback className="bg-amber-50">
              <DaisyIcon />
            </AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-xl">Daisy</CardTitle>
            <CardDescription className="truncate max-w-sm">
                {isLoadingMessages && !currentThread ? 'Loading...' : (currentThread?.title || 'New Chat')}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden pt-6">
        <ScrollArea className="h-full pr-4" viewportRef={viewportRef}>
          <div className="space-y-6">
            {optimisticMessages.map((message) => (
              <div key={message.id} className={cn('flex items-start gap-3', message.role === 'user' ? 'justify-end' : '')}>
                {message.role === 'model' && (
                  <Avatar className="w-8 h-8 border">
                    <AvatarFallback className="bg-amber-50"><DaisyIcon/></AvatarFallback>
                  </Avatar>
                )}
                <div className={cn(
                    'rounded-lg px-4 py-3 max-w-[85%] shadow-sm text-sm',
                    message.role === 'user' 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-secondary',
                    message.isOptimistic && 'opacity-75'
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
             {isAiResponding && (
                <div className="flex items-start gap-3">
                    <Avatar className="w-8 h-8 border">
                        <AvatarFallback className="bg-amber-50"><DaisyIcon/></AvatarFallback>
                    </Avatar>
                    <div className="rounded-lg px-4 py-3 max-w-[85%] bg-secondary flex items-center shadow-sm">
                        <TypingIndicator />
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
            disabled={isAiResponding}
            className="flex-grow"
          />
          <Button onClick={handleSend} disabled={isAiResponding || !input.trim()}>
            <Send className="h-4 w-4" />
            <span className="sr-only">Send</span>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
