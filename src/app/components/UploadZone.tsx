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
    console.error("DEBUG: handleChange fired! Files:", e.target.files);
    if (e.target.files && e.target.files.length > 0) {
      console.error("DEBUG: calling onFile with", e.target.files[0].name);
      onFile(e.target.files[0]);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-2xl border-2 border-dashed p-10 flex flex-col items-center justify-center transition-all ${
        isDragActive
          ? "border-accent bg-[var(--color-bg-2)]"
          : "border-[var(--color-border)] hover:bg-[var(--color-bg-2)]"
      }`}
      style={{ minHeight: "260px" }}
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
          background: "var(--color-bg)",
          color: "var(--color-text)",
          boxShadow: "0 4px 14px 0 rgba(0,0,0,0.05)",
          transform: isDragActive ? "scale(1.1)" : "scale(1)",
        }}
      >
        <UploadCloud size={28} />
      </div>
      <p className="text-[15px] font-medium mb-1" style={{ color: "var(--color-text)" }}>
        {isDragActive ? "Drop video here" : "Upload a video file"}
      </p>
      <p className="text-[13px]" style={{ color: "var(--color-muted)" }}>
        Drag and drop, or click to browse
      </p>
      <div className="text-[11px] mt-6 px-3 py-1 rounded border opacity-70" style={{ borderColor: 'var(--color-border)', color: 'var(--color-hint)'}}>
        Supports MP4, MOV, WebM, MKV
      </div>
    </div>
  );
}
