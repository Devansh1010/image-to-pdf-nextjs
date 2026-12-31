"use client";

import { useRef, useState } from "react";
import { ImagePlus, UploadCloud } from "lucide-react";

interface UploadZoneProps {
  onFilesAdded: (files: File[]) => void;
  compact?: boolean;
}

export function UploadZone({ onFilesAdded, compact = false }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const valid = Array.from(fileList).filter((file) =>
      file.type.startsWith("image/")
    );
    if (valid.length > 0) {
      onFilesAdded(valid);
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={[
        "group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all",
        compact ? "px-4 py-5" : "px-6 py-14 sm:py-16",
        isDragging
          ? "border-indigo-500 bg-indigo-50/70 ring-4 ring-indigo-100"
          : "border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/30",
      ].join(" ")}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />

      <div
        className={[
          "flex items-center justify-center rounded-2xl transition-colors",
          compact ? "mb-2 h-10 w-10" : "mb-4 h-14 w-14",
          isDragging
            ? "bg-indigo-600 text-white"
            : "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100",
        ].join(" ")}
      >
        {compact ? (
          <ImagePlus className="h-5 w-5" />
        ) : (
          <UploadCloud className="h-7 w-7" />
        )}
      </div>

      {compact ? (
        <p className="text-sm font-medium text-slate-700">
          Drop more images here or{" "}
          <span className="text-indigo-600 underline-offset-2 group-hover:underline">
            browse files
          </span>
        </p>
      ) : (
        <>
          <h2 className="text-lg font-semibold text-slate-900">
            Drop your images here
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500">
            Select one or more images to merge into a single PDF, or tick one
            box to export each page as its own separate PDF (up to 10 at once).
          </p>
          <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors group-hover:bg-indigo-700">
            <ImagePlus className="h-4 w-4" />
            Choose Images
          </span>
          <p className="mt-4 text-xs text-slate-400">
            Supports JPG, PNG, WebP, GIF, BMP • Original filenames preserved
          </p>
        </>
      )}
    </div>
  );
}
