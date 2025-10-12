'use client';
import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, Loader2 } from 'lucide-react';
import { cbtChat, CbtInput } from '@/ai/flows/cbt-flow';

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
            content: [{ text: "Sorry, I'm having trouble connecting right now." }]
        };
        setMessages(prev => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Bot /> CBT Chat</CardTitle>
        <CardDescription>A space to explore your thoughts and feelings with an AI assistant.</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow overflow-hidden">
        <ScrollArea className="h-full pr-4" ref={scrollAreaRef}>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
                <Avatar className="w-8 h-8">
                    <AvatarFallback>B</AvatarFallback>
                </Avatar>
                <div className="rounded-lg px-4 py-2 max-w-[75%] bg-secondary">
                    <p>Hello! I'm here to help you explore your thoughts and feelings. What's on your mind today?</p>
                </div>
            </div>

            {messages.map((message, index) => (
              <div key={index} className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}>
                {message.role === 'model' && (
                  <Avatar className="w-8 h-8">
                    <AvatarFallback>B</AvatarFallback>
                  </Avatar>
                )}
                <div className={`rounded-lg px-4 py-2 max-w-[75%] ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>
                  <p>{message.content[0].text}</p>
                </div>
              </div>
            ))}
             {isLoading && (
                <div className="flex items-start gap-3">
                    <Avatar className="w-8 h-8">
                        <AvatarFallback>B</AvatarFallback>
                    </Avatar>
                    <div className="rounded-lg px-4 py-2 max-w-[75%] bg-secondary flex items-center">
                        <Loader2 className="h-5 w-5 animate-spin"/>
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
            placeholder="Type your message..."
            disabled={isLoading}
          />
          <Button onClick={handleSend} disabled={isLoading}>
            <Send className="mr-2 h-4 w-4" /> Send
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
