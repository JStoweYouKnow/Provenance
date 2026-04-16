"use client";

import { useState, useRef, DragEvent, ChangeEvent } from "react";
import { UploadCloud, Layers } from "lucide-react";

const FORMAT_CHIPS = ["MP4", "MOV", "ProRes", "MXF", "WebM", "JPG", "PNG", "EXR", "DPX", "DNG"];

export function UploadZone({
  onFile,
  onFiles,
  disabled = false,
}: {
  onFile?: (file: File) => void;
  /** Called when one or more files are submitted. Prefer this over onFile for batch support. */
  onFiles?: (files: File[]) => void;
  disabled?: boolean;
}) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [dragCount, setDragCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const dispatch = (files: File[]) => {
    if (files.length === 0) return;
    if (onFiles) {
      onFiles(files);
    } else if (onFile) {
      onFile(files[0]);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragActive(true);
    setDragCount(e.dataTransfer.items?.length ?? 0);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragActive(false);
    setDragCount(0);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragActive(false);
    setDragCount(0);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) dispatch(files);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) dispatch(files);
    // Reset so the same file can be re-selected
    if (inputRef.current) inputRef.current.value = "";
  };

  const multipleDropping = isDragActive && dragCount > 1;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-sm border-2 border-dashed p-10 flex flex-col items-center justify-center transition-all ide-editor-surface ${
        disabled
          ? "opacity-50 pointer-events-none"
          : isDragActive
            ? "border-[var(--color-accent)]"
            : "border-[var(--ide-border)] hover:bg-[var(--ide-list-hover)]"
      }`}
      style={{ minHeight: "240px", background: "var(--ide-panel)" }}
    >
      <input
        type="file"
        accept="video/*,image/*,.mxf,.exr,.dpx,.dng"
        multiple
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        ref={inputRef}
        onChange={handleChange}
        title="Upload media files"
        disabled={disabled}
      />
      <div
        className="mb-4 rounded-full p-4 flex items-center justify-center transition-transform duration-300"
        style={{
          background: "var(--ide-activity-active)",
          color: "var(--ide-fg)",
          transform: isDragActive ? "scale(1.06)" : "scale(1)",
        }}
      >
        {multipleDropping ? <Layers size={28} /> : <UploadCloud size={28} />}
      </div>

      <p className="text-[14px] font-medium mb-1 font-mono-ide" style={{ color: "var(--ide-fg)" }}>
        {multipleDropping
          ? `Drop ${dragCount} files`
          : isDragActive
            ? "Drop file here"
            : "Upload media — single or batch"}
      </p>
      <p className="text-[12px] font-mono-ide" style={{ color: "var(--ide-fg-muted)" }}>
        Drag &amp; drop one or multiple files, or click to browse
      </p>

      <div className="flex flex-wrap justify-center gap-1.5 mt-5">
        {FORMAT_CHIPS.map((fmt) => (
          <span
            key={fmt}
            className="text-[10px] px-2 py-0.5 rounded-sm border font-mono-ide opacity-80"
            style={{ borderColor: "var(--ide-border)", color: "var(--ide-fg-dim)" }}
          >
            {fmt}
          </span>
        ))}
      </div>

      <p className="text-[10px] mt-3 font-mono-ide" style={{ color: "var(--ide-fg-dim)" }}>
        Max 500 MB · Files are not persisted
      </p>
    </div>
  );
}
