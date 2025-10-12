'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { Entry } from '@/lib/definitions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Loader2, Save, Tag, X, Sparkles, Smile, Meh, Frown, Trash2 } from 'lucide-react';
import { useDoc, useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { createEntry, updateEntry, deleteEntry } from '@/lib/data';
import { calculateMood } from '@/ai/flows/mood-flow';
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
} from "@/components/ui/alert-dialog";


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
  const router = useRouter();
  // Using a ref to track the current entry ID to avoid stale closures in debounced functions
  const entryIdRef = useRef(searchParams.get('id'));

  const { user } = useUser();
  const { firestore } = useFirebase();

  const entryRef = useMemoFirebase(
    () => (firestore && user && entryIdRef.current ? doc(firestore, 'users', user.uid, 'entries', entryIdRef.current) : null),
    [firestore, user, entryIdRef.current]
  );

  const { data: entry, error, isLoading: isLoadingEntry } = useDoc<Entry>(entryRef);

  const { toast } = useToast();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mood, setMood] = useState<number | undefined>(undefined);
  const [isDirty, setIsDirty] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Update entryId ref when search params change
  useEffect(() => {
    entryIdRef.current = searchParams.get('id');
  }, [searchParams]);

  useEffect(() => {
    if (entry) {
      setTitle(entry.title || '');
      setContent(entry.content || '');
      setMood(entry.mood);
      setTags(entry.tags || []);
      setIsDirty(false); // Reset dirty state after loading
    } else if (!entryIdRef.current) {
        // Reset form for new entry
        setTitle('');
        setContent('');
        setMood(undefined);
        setTags([]);
        setIsDirty(false);
    }
  }, [entry]);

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
        setIsDirty(true);
      }
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
    setIsDirty(true);
  };
  
  const handleSave = useCallback(async (isAutoSave = false) => {
    if (!isDirty || !content || !firestore || !user) {
      if (!content && !isAutoSave) {
          toast({ variant: 'destructive', title: 'Cannot Save', description: 'Content cannot be empty.' });
      }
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

      if (entryIdRef.current) {
        await updateEntry(firestore, user.uid, entryIdRef.current, payload);
        if (!isAutoSave) {
          toast({ title: 'Entry Updated!', description: 'Your changes have been saved.' });
        }
      } else {
        const newEntryRef = await createEntry(firestore, user.uid, payload);
        entryIdRef.current = newEntryRef.id; // Start auto-saving to the new entry
        if (!isAutoSave) {
          toast({ title: 'Entry Saved!', description: 'Your new entry was saved successfully.' });
        }
        // Update URL without a full page reload to enable auto-saving for the new doc
        router.replace(`/diary?id=${newEntryRef.id}`, { scroll: false });
      }
      setIsDirty(false);
    } catch (err: any) {
      console.error("Error saving entry:", err);
      if (!isAutoSave) {
        toast({ variant: 'destructive', title: 'Save Failed', description: err.message || "Couldn't save entry." });
      }
    } finally {
      setIsSaving(false);
    }
  }, [title, content, tags, toast, firestore, user, router, isDirty]);

  // Auto-save logic
  useEffect(() => {
    if (isDirty) {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(() => {
        handleSave(true);
      }, 2000); // 2-second debounce
    }
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [title, content, tags, isDirty, handleSave]);
  
  const handleDeleteConfirm = async () => {
    if (!entryIdRef.current || !firestore || !user) return;
    setIsDeleting(true);
    try {
      await deleteEntry(firestore, user.uid, entryIdRef.current);
      toast({ title: 'Entry Deleted', description: 'Your entry has been permanently removed.' });
      router.push('/my-diary');
    } catch (err: any) {
      console.error("Error deleting entry:", err);
      toast({ variant: 'destructive', title: 'Delete Failed', description: err.message || "Couldn't delete entry." });
      setIsDeleting(false);
    }
  }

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
             {isSaving && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /><span>Saving...</span></div>}
            <Button onClick={() => handleSave(false)} disabled={isSaving || !isDirty} className="bg-gradient-to-r from-primary to-accent text-primary-foreground">
                <Save className="mr-2 h-4 w-4" />
                Save
            </Button>
            {entryIdRef.current && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" disabled={isDeleting}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete your diary entry.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDeleteConfirm}>
                      {isDeleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Continue
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
        </div>
        
        <Input 
          value={title}
          onChange={(e) => { setTitle(e.target.value); setIsDirty(true); }}
          placeholder="Your Title Here..."
          className="text-3xl font-bold border-none shadow-none focus-visible:ring-0 p-0 mb-4 h-auto bg-transparent notebook-textarea"
          style={{ lineHeight: '2.5rem' }}
        />

        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => { setContent(e.target.value); setIsDirty(true); }}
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
