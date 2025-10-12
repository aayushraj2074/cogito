import { NotebookEditor } from "@/components/diary/notebook-editor";
import { Suspense } from "react";

function Editor() {
    return <NotebookEditor />;
}

export default function DiaryPage() {
  return (
    <div className="w-full max-w-4xl mx-auto">
        <Suspense fallback={<div>Loading...</div>}>
            <Editor />
        </Suspense>
    </div>
  );
}
