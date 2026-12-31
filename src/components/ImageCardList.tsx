"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Trash2,
  X,
} from "lucide-react";
import { ImageItem, MAX_SEPARATE_PDFS_PER_BATCH } from "@/lib/types";
import { formatBytes } from "@/lib/filename";

interface ImageCardListProps {
  items: ImageItem[];
  separatePdfs: boolean;
  batchIndex: number;
  onMove: (fromIndex: number, toIndex: number) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
  onRename: (id: string, newName: string) => void;
}

export function ImageCardList({
  items,
  separatePdfs,
  batchIndex,
  onMove,
  onRemove,
  onClearAll,
  onRename,
}: ImageCardListProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const batchStart = batchIndex * MAX_SEPARATE_PDFS_PER_BATCH;
  const batchEnd = batchStart + MAX_SEPARATE_PDFS_PER_BATCH;

  const handleDragStart = (index: number) => {
    setDragIndex(index);
  };

  const handleDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    index: number
  ) => {
    e.preventDefault();
    if (overIndex !== index) {
      setOverIndex(index);
    }
  };

  const handleDrop = (index: number) => {
    if (dragIndex !== null && dragIndex !== index) {
      onMove(dragIndex, index);
    }
    setDragIndex(null);
    setOverIndex(null);
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Selected Images ({items.length})
          </h2>
          <p className="text-xs text-slate-500">
            {separatePdfs
              ? "Each image becomes its own PDF. Edit names below if needed."
              : "Drag cards or use arrows to set the page order."}
          </p>
        </div>

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear all
        </button>
      </div>

      <div className="space-y-2.5">
        {items.map((item, index) => {
          const isInCurrentBatch =
            !separatePdfs || (index >= batchStart && index < batchEnd);
          const isOver = overIndex === index && dragIndex !== index;

          return (
            <div
              key={item.id}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={() => handleDrop(index)}
              onDragEnd={handleDragEnd}
              className={[
                "flex flex-col gap-3 rounded-xl border bg-white p-3 transition-all sm:flex-row sm:items-center",
                isOver
                  ? "border-indigo-500 ring-2 ring-indigo-100"
                  : "border-slate-200 hover:border-slate-300",
                dragIndex === index ? "opacity-50" : "opacity-100",
                !isInCurrentBatch ? "bg-slate-50/80 opacity-65" : "",
              ].join(" ")}
            >
              {/* Drag handle & thumbnail */}
              <div className="flex items-center gap-2.5">
                <span
                  title="Drag to reorder"
                  className="cursor-grab text-slate-400 hover:text-slate-600 active:cursor-grabbing"
                >
                  <GripVertical className="h-4 w-4" />
                </span>

                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={item.originalName}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-1 top-1 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {index + 1}
                  </span>
                </div>
              </div>

              {/* Info & editable filename */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {item.originalName}
                  </p>
                  {separatePdfs && !isInCurrentBatch && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                      Batch {Math.floor(index / MAX_SEPARATE_PDFS_PER_BATCH) + 1}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500">
                  {item.width} × {item.height} px •{" "}
                  {formatBytes(item.sizeBytes)}
                </p>

                {separatePdfs && (
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <label
                      htmlFor={`name-${item.id}`}
                      className="shrink-0 text-[11px] font-medium text-slate-500"
                    >
                      PDF name:
                    </label>
                    <div className="flex min-w-0 flex-1 items-center rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
                      <input
                        id={`name-${item.id}`}
                        type="text"
                        value={item.customName}
                        onChange={(e) => onRename(item.id, e.target.value)}
                        placeholder={`document-page-${String(index + 1).padStart(2, "0")}`}
                        className="w-full min-w-0 bg-transparent text-xs text-slate-800 outline-none"
                      />
                      <span className="shrink-0 pl-1 text-xs font-medium text-slate-400">
                        .pdf
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Reorder & remove actions */}
              <div className="flex items-center justify-end gap-1 sm:flex-col sm:gap-1">
                <button
                  type="button"
                  onClick={() => onMove(index, index - 1)}
                  disabled={index === 0}
                  aria-label="Move image up"
                  className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onMove(index, index + 1)}
                  disabled={index === items.length - 1}
                  aria-label="Move image down"
                  className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label="Remove image"
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
