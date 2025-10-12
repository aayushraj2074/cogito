import { NotebookEditor } from "@/components/diary/notebook-editor";
import { Suspense } from "react";

function Editor() {
    return <NotebookEditor />;
}

export default function DiaryPage() {
  return (
    <div className="w-full max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold tracking-tight mb-8">What's on your mind?</h1>
        <Suspense fallback={<div>Loading...</div>}>
            <Editor />
        </Suspense>
    </div>
  );
}
