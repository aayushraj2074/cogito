'use client';
import { useState, useRef, useEffect, useOptimistic, useTransition } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, Loader2, Sparkles, User as UserIcon } from 'lucide-react';
import { cbtChat } from '@/ai/flows/cbt-flow';
import { useCollection, useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { addMessageToThread, createCbtThread } from '@/lib/data';
import { collection, query, orderBy, Timestamp } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import type { CbtMessage } from '@/lib/definitions';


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

const SunflowerIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-yellow-500">
        <circle cx="12" cy="12" r="3" fill="currentColor" className="text-yellow-700" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
    </svg>
)

export function CbtChatArea({ threadId, onNewThreadCreated }: CbtChatAreaProps) {
  const [input, setInput] = useState('');
  const [isAiResponding, setIsAiResponding] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { user } = useUser();
  const { firestore } = useFirebase();
  const [isNewChat, setIsNewChat] = useState(threadId === null);
  const [isPending, startTransition] = useTransition();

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
    if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTo({
            top: scrollAreaRef.current.scrollHeight,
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
        setOptimisticMessages({
            role: 'model',
            content: '...', // Placeholder for typing indicator
            id: `optimistic-model-${Date.now()}`,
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

            const historyForAI = (isNewChat ? [] : (messages || [])).map(m => ({
                role: m.role,
                content: [{ text: m.content }]
            }));
            
            const responseText = await cbtChat({
                history: historyForAI,
                message: userMessageContent
            });

            await addMessageToThread(firestore, user.uid, currentThreadId, { role: 'model', content: responseText });
        }

      } catch (error) {
        console.error("Failed to process chat message:", error);
      } finally {
        setIsAiResponding(false);
        setIsNewChat(false);
      }
    }
  };

  if (isLoadingMessages && threadId) {
    return (
        <div className="h-full flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin" />
        </div>
    )
  }

  if (isNewChat && !isAiResponding) {
     return (
        <Card className="h-full flex flex-col max-w-full mx-auto w-full">
            <CardContent className="flex-grow pt-6 flex flex-col items-center justify-center text-center">
                 <Sparkles className="w-16 h-16 text-muted-foreground/50" />
                <h2 className="mt-4 text-xl font-semibold">Co-Leo CBT Assistant</h2>
                <p className="mt-2 text-muted-foreground">Start a new conversation to explore your thoughts.</p>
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
                <Button onClick={handleSend} disabled={isAiResponding || !input.trim()} size="icon">
                    <Send className="h-4 w-4" />
                    <span className="sr-only">Send</span>
                </Button>
                </div>
            </CardFooter>
        </Card>
    );
  }

  const finalMessages = optimisticMessages.filter(m => !(m.role === 'model' && m.isOptimistic));
  const showTypingIndicator = optimisticMessages.some(m => m.role === 'model' && m.isOptimistic);


  return (
    <Card className="h-full flex flex-col max-w-full mx-auto w-full">
      <CardContent className="flex-grow overflow-hidden pt-6">
        <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
          <div className="space-y-6">
            {finalMessages.map((message) => (
              <div key={message.id} className={cn('flex items-start gap-3', message.role === 'user' ? 'justify-end' : '')}>
                {message.role === 'model' && (
                  <Avatar className="w-8 h-8 border">
                    <AvatarFallback className="bg-yellow-100"><SunflowerIcon/></AvatarFallback>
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
             {showTypingIndicator && (
                <div className="flex items-start gap-3">
                    <Avatar className="w-8 h-8 border">
                        <AvatarFallback className="bg-yellow-100"><SunflowerIcon/></AvatarFallback>
                    </Avatar>
                    <div className="rounded-lg px-4 py-3 max-w-[85%] bg-secondary flex items-center shadow-sm">
                        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mr-2"/>
                        <span className="text-muted-foreground text-sm italic">Co-Leo is typing...</span>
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
          <Button onClick={handleSend} disabled={isAiResponding || !input.trim()} size="icon">
            <Send className="h-4 w-4" />
            <span className="sr-only">Send</span>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
