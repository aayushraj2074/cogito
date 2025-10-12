'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import useSWR, { useSWRConfig } from 'swr';
import { useToast } from '@/hooks/use-toast';
import type { Entry } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Smile, Meh, Frown, Calendar, Tag, X, Plus } from 'lucide-react';

const fetcher = (url: string) => fetch(url).then((res) => {
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Failed to fetch data');
    return res.json();
});

const MoodIcon = ({ mood }: { mood: number }) => {
  if (mood > 7) return <Smile className="h-5 w-5 text-green-500" />;
  if (mood > 4) return <Meh className="h-5 w-5 text-yellow-500" />;
  return <Frown className="h-5 w-5 text-red-500" />;
};

export function NotebookEditor() {
  const searchParams = useSearchParams();
  const entryId = searchParams.get('id');
  const { data: entry, error, isLoading: isLoadingEntry } = useSWR<Entry | null>(
    entryId ? `/api/entries/${entryId}` : null,
    fetcher
  );

  const { mutate } = useSWRConfig();
  const { toast } = useToast();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (entry) {
      setTitle(entry.title);
      setContent(entry.content);
      setMood(entry.mood);
      setTags(entry.tags);
    } else {
        // Reset form for new entry
        setTitle('');
        setContent('');
        setMood(5);
        setTags([]);
    }
  }, [entry, entryId]);

  useEffect(() => {
    setWordCount(content.split(/\s+/).filter(Boolean).length);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [content]);

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const newTag = tagInput.trim();
      if (newTag && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };
  
  const handleSave = useCallback(async () => {
    if (!content) {
      toast({ variant: 'destructive', title: 'Content is empty', description: 'Please write something before saving.' });
      return;
    }
    setIsSaving(true);
    
    const payload = { title: title || 'Untitled', content, mood, tags };
    const url = entryId ? `/api/entries/${entryId}` : '/api/entries';
    const method = entryId ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const savedEntry = await response.json();
      if (!response.ok) throw new Error(savedEntry.error || 'Failed to save entry');
      
      toast({ title: 'Entry Saved!', description: 'Your thoughts are safe.' });

      // Revalidate entries list and the current entry
      mutate('/api/entries');
      if (entryId) {
        mutate(`/api/entries/${entryId}`);
      }
      
      if (!entryId) {
        // If it's a new entry, redirect to its edit page
        router.push(`/diary?id=${savedEntry.id}`);
      }
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Save Failed', description: err.message });
    } finally {
      setIsSaving(false);
    }
  }, [entryId, title, content, mood, tags, toast, mutate, router]);
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSave]);


  if (isLoadingEntry) {
    return <div className="flex justify-center items-center h-96"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }
  if (error) {
    return <p className="text-destructive">Failed to load entry.</p>;
  }

  return (
    <div className="notebook-container">
      <div className="notebook-spiral">
        <div className="notebook-spiral-holes"></div>
        <div className="notebook-spiral-wire"></div>
      </div>
      <div className="notebook-paper">
        <div className="absolute top-4 right-8 flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{wordCount} words</span>
            <Button onClick={handleSave} disabled={isSaving} className="bg-gradient-to-r from-primary to-accent text-primary-foreground">
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save
            </Button>
        </div>
        
        <Input 
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Your Title Here..."
          className="text-3xl font-bold border-none shadow-none focus-visible:ring-0 p-0 mb-4 h-auto bg-transparent notebook-textarea"
          style={{ lineHeight: '2.5rem' }}
        />

        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What's on your mind?"
          className="w-full min-h-[50vh] bg-transparent border-none p-0 focus:outline-none resize-none overflow-hidden text-base notebook-textarea"
        />

        <div className="mt-8 pt-8 border-t border-dashed">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-3"><MoodIcon mood={mood} /> Mood</label>
                    <Slider
                        value={[mood]}
                        onValueChange={(value) => setMood(value[0])}
                        min={1}
                        max={10}
                        step={1}
                    />
                </div>
                 <div>
                    <label className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-3"><Tag className="w-5 h-5"/> Tags</label>
                    <div className="flex flex-wrap gap-2 items-center">
                        {tags.map(tag => (
                            <Badge key={tag} variant="secondary" className="pl-2">
                                {tag}
                                <button onClick={() => removeTag(tag)} className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5">
                                    <X className="w-3 h-3"/>
                                </button>
                            </Badge>
                        ))}
                        <Input
                            type="text"
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={handleTagKeyDown}
                            placeholder="Add a tag..."
                            className="flex-1 h-8 min-w-[100px]"
                        />
                    </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}

// Need to import useRouter
import { useRouter } from 'next/navigation';
