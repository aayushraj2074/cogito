'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { Entry } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Tag, X, Sparkles, Smile, Meh, Frown } from 'lucide-react';
import { useDoc, useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { createEntry, updateEntry } from '@/lib/data';
import { calculateMood } from '@/ai/flows/mood-flow';

function MoodDisplay({ mood }: { mood: number | undefined }) {
    if (mood === undefined || mood === null) {
        return (
            <div className="text-sm text-muted-foreground bg-secondary/50 rounded-md p-3">
                The mood for this entry will be automatically calculated when you save.
            </div>
        );
    }

    let MoodIcon, moodLabel, colorClass;
    if (mood > 7) {
        MoodIcon = Smile;
        moodLabel = 'Happy';
        colorClass = 'text-green-500';
    } else if (mood > 4) {
        MoodIcon = Meh;
        moodLabel = 'Neutral';
        colorClass = 'text-yellow-500';
    } else {
        MoodIcon = Frown;
        moodLabel = 'Sad';
        colorClass = 'text-red-500';
    }

    return (
        <div className="flex items-center gap-4 bg-secondary/50 rounded-md p-3">
            <MoodIcon className={`w-8 h-8 ${colorClass}`} />
            <div>
                <div className="font-semibold">{moodLabel}</div>
                <div className="text-sm text-muted-foreground">Mood score: {mood}/10</div>
            </div>
        </div>
    );
}

export function NotebookEditor() {
  const searchParams = useSearchParams();
  const entryId = searchParams.get('id');
  const { user } = useUser();
  const { firestore } = useFirebase();
  const router = useRouter();

  const entryRef = useMemoFirebase(
    () => (firestore && user && entryId ? doc(firestore, 'users', user.uid, 'entries', entryId) : null),
    [firestore, user, entryId]
  );

  const { data: entry, error, isLoading: isLoadingEntry } = useDoc<Entry>(entryRef);

  const { toast } = useToast();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [mood, setMood] = useState<number | undefined>(undefined);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (entry) {
      setTitle(entry.title || '');
      setContent(entry.content || '');
      setMood(entry.mood);
      setTags(entry.tags || []);
    } else if (!entryId) {
        // Reset form for new entry
        setTitle('');
        setContent('');
        setMood(undefined);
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
    if (!content || !firestore || !user) {
      toast({ variant: 'destructive', title: 'Cannot Save', description: 'Content is empty or user is not logged in.' });
      return;
    }
    setIsSaving(true);
    
    try {
      const calculatedMood = await calculateMood({ content });
      setMood(calculatedMood);

      const payload = { 
        title: title || 'Untitled', 
        content, 
        mood: calculatedMood ?? 8, 
        tags 
      };
      
      const quotes = [
        "Your thoughts are now saved and sound.",
        "Well done for taking the time to reflect.",
        "Every entry is a step on your journey.",
        "Your story matters.",
        "Reflection is the lamp of the heart."
      ];
      const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

      if (entryId) {
        await updateEntry(firestore, user.uid, entryId, payload);
        toast({ title: 'Entry Updated!', description: randomQuote });
      } else {
        const newEntryRef = await createEntry(firestore, user.uid, payload);
        toast({ title: 'Entry Saved!', description: randomQuote });
        router.push(`/diary?id=${newEntryRef.id}`);
      }
    } catch (err: any) {
      console.error("Error saving entry:", err);
      toast({ variant: 'destructive', title: 'Save Failed', description: err.message || "Couldn't analyze mood or save entry." });
    } finally {
      setIsSaving(false);
    }
  }, [entryId, title, content, tags, toast, firestore, user, router]);
  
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
    return <p className="text-destructive">Failed to load entry. You might not have permission to view it.</p>;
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
                    <label className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-3"><Sparkles className="w-5 h-5 text-primary"/> AI Mood Analysis</label>
                    <MoodDisplay mood={mood} />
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
