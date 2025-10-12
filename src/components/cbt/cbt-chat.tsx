'use client';
import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, Loader2, Sparkles } from 'lucide-react';
import { cbtChat, CbtInput } from '@/ai/flows/cbt-flow';
import { cn } from '@/lib/utils';

type Message = CbtInput['history'][number];

export function CbtChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTo({
            top: scrollAreaRef.current.scrollHeight,
            behavior: 'smooth'
        });
    }
  }, [messages]);

  const handleSend = async () => {
    if (input.trim() && !isLoading) {
      const userMessage: Message = { 
        role: 'user', 
        content: [{ text: input }] 
      };
      setMessages(prev => [...prev, userMessage]);
      setInput('');
      setIsLoading(true);

      try {
        const responseText = await cbtChat({ 
            history: messages,
            message: input 
        });
        const botMessage: Message = { 
            role: 'model', 
            content: [{ text: responseText }] 
        };
        setMessages(prev => [...prev, botMessage]);
      } catch (error) {
        console.error("Failed to get bot response:", error);
        const errorMessage: Message = { 
            role: 'model', 
            content: [{ text: "Sorry, I'm having trouble connecting right now. Please try again in a moment." }]
        };
        setMessages(prev => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <Card className="h-full flex flex-col max-w-3xl mx-auto w-full">
      <CardHeader className="text-center">
        <div className="flex justify-center items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary"/>
            <CardTitle>CBT Assistant</CardTitle>
        </div>
        <CardDescription>An AI-powered space to explore your thoughts and feelings.</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow overflow-hidden">
        <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
          <div className="space-y-6">
            <div className="flex items-start gap-3">
                <Avatar className="w-8 h-8 border">
                    <AvatarFallback><Bot size={18}/></AvatarFallback>
                </Avatar>
                <div className="rounded-lg px-4 py-3 max-w-[85%] bg-secondary shadow-sm">
                    <p className="text-sm">Hello! I'm here to help you explore your thoughts and feelings using CBT principles. What's on your mind today?</p>
                </div>
            </div>

            {messages.map((message, index) => (
              <div key={index} className={cn('flex items-start gap-3', message.role === 'user' ? 'justify-end' : '')}>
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
                  <p className="whitespace-pre-wrap">{message.content[0].text}</p>
                </div>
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
