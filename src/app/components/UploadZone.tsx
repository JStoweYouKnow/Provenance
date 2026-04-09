"use client";

import { useState, useRef, DragEvent, ChangeEvent } from "react";
import { UploadCloud } from "lucide-react";

export function UploadZone({ onFile }: { onFile: (file: File) => void }) {
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFile(e.target.files[0]);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-sm border-2 border-dashed p-10 flex flex-col items-center justify-center transition-all ide-editor-surface ${
        isDragActive
          ? "border-[var(--color-accent)]"
          : "border-[var(--ide-border)] hover:bg-[var(--ide-list-hover)]"
      }`}
      style={{ minHeight: "240px", background: "var(--ide-panel)" }}
    >
      <input 
        type="file" 
        accept="video/*" 
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
        ref={inputRef} 
        onChange={handleChange} 
        title="Upload video"
      />
      <div
        className="mb-4 rounded-full p-4 flex items-center justify-center transition-transform duration-300"
        style={{
          background: "var(--ide-activity-active)",
          color: "var(--ide-fg)",
          transform: isDragActive ? "scale(1.06)" : "scale(1)",
        }}
      >
        <UploadCloud size={28} />
      </div>
      <p className="text-[14px] font-medium mb-1 font-mono-ide" style={{ color: "var(--ide-fg)" }}>
        {isDragActive ? "Drop video here" : "Upload a video file"}
      </p>
      <p className="text-[12px] font-mono-ide" style={{ color: "var(--ide-fg-muted)" }}>
        Drag and drop, or click to browse
      </p>
      <div
        className="text-[11px] mt-6 px-3 py-1 rounded-sm border font-mono-ide opacity-90"
        style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)" }}
      >
        Supports MP4, MOV, WebM, MKV
      </div>
    </div>
  );
}
