"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Header } from "@/components/Header";
import { UploadZone } from "@/components/UploadZone";
import { ImageCardList } from "@/components/ImageCardList";
import { SettingsPanel } from "@/components/SettingsPanel";
import { ResultsModal } from "@/components/ResultsModal";
import {
  ConversionOptions,
  GeneratedPdf,
  ImageItem,
  MAX_SEPARATE_PDFS_PER_BATCH,
} from "@/lib/types";
import {
  buildCombinedBaseName,
  buildMeaningfulBaseName,
} from "@/lib/filename";
import { generatePdfs } from "@/lib/pdfGenerator";

async function readImageDimensions(
  previewUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || img.width || 0,
        height: img.naturalHeight || img.height || 0,
      });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = previewUrl;
  });
}

export default function HomePage() {
  const [items, setItems] = useState<ImageItem[]>([]);
  const [options, setOptions] = useState<ConversionOptions>({
    separatePdfs: false,
    pageSize: "a4",
    orientation: "auto",
    margin: "small",
    singleFileName: "",
    batchIndex: 0,
  });
  const [userEditedName, setUserEditedName] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<GeneratedPdf[] | null>(null);

  const itemsRef = useRef<ImageItem[]>([]);
  const resultsRef = useRef<GeneratedPdf[] | null>(null);
  itemsRef.current = items;
  resultsRef.current = results;

  // Cleanup object URLs on unmount.
  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      resultsRef.current?.forEach((pdf) => URL.revokeObjectURL(pdf.url));
    };
  }, []);

  // Keep default combined PDF name meaningful whenever images change (unless user manually edited it).
  useEffect(() => {
    if (!userEditedName) {
      setOptions((prev) => ({
        ...prev,
        singleFileName: items.length > 0 ? buildCombinedBaseName(items) : "",
      }));
    }
  }, [items, userEditedName]);

  // Clamp batchIndex if items are removed.
  useEffect(() => {
    const totalBatches = Math.max(
      1,
      Math.ceil(items.length / MAX_SEPARATE_PDFS_PER_BATCH)
    );
    if (options.batchIndex >= totalBatches) {
      setOptions((prev) => ({ ...prev, batchIndex: totalBatches - 1 }));
    }
  }, [items.length, options.batchIndex]);

  const handleFilesAdded = useCallback(async (files: File[]) => {
    setError(null);
    const startIndex = itemsRef.current.length;

    const loaded = await Promise.all(
      files.map(async (file, offset) => {
        const previewUrl = URL.createObjectURL(file);
        const { width, height } = await readImageDimensions(previewUrl);
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}-${offset}`,
          file,
          originalName: file.name || `image-${startIndex + offset + 1}.png`,
          customName: buildMeaningfulBaseName(
            file.name || "",
            startIndex + offset
          ),
          previewUrl,
          width,
          height,
          sizeBytes: file.size,
        } satisfies ImageItem;
      })
    );

    setItems((prev) => [...prev, ...loaded]);
  }, []);

  const handleMove = useCallback((fromIndex: number, toIndex: number) => {
    setItems((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const handleRemove = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const handleClearAll = useCallback(() => {
    setItems((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
    setUserEditedName(false);
    setError(null);
    setOptions((prev) => ({ ...prev, batchIndex: 0, singleFileName: "" }));
  }, []);

  const handleRename = useCallback((id: string, newName: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, customName: newName } : item
      )
    );
  }, []);

  const handleOptionsChange = useCallback(
    (next: Partial<ConversionOptions>) => {
      if (typeof next.singleFileName === "string") {
        setUserEditedName(true);
      }
      setOptions((prev) => ({ ...prev, ...next }));
    },
    []
  );

  const handleCloseResults = useCallback(() => {
    setResults((prev) => {
      prev?.forEach((pdf) => URL.revokeObjectURL(pdf.url));
      return null;
    });
  }, []);

  const handleConvert = useCallback(async () => {
    setError(null);
    setIsConverting(true);
    setProgress({ current: 0, total: items.length });

    try {
      const generated = await generatePdfs(items, options, (current, total) =>
        setProgress({ current, total })
      );
      setResults((prev) => {
        prev?.forEach((pdf) => URL.revokeObjectURL(pdf.url));
        return generated;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating your PDF."
      );
    } finally {
      setIsConverting(false);
      setProgress(null);
    }
  }, [items, options]);

  const zipBaseName = useMemo(() => {
    const start = options.batchIndex * MAX_SEPARATE_PDFS_PER_BATCH;
    const batchItems = items.slice(start, start + MAX_SEPARATE_PDFS_PER_BATCH);
    const base = buildCombinedBaseName(batchItems);
    return batchItems.length > 1 ? `${base}-pdfs` : base;
  }, [items, options.batchIndex]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {error && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="rounded p-0.5 hover:bg-red-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left column: Upload zone & image list */}
          <section className="space-y-4 lg:col-span-8">
            <UploadZone
              onFilesAdded={handleFilesAdded}
              compact={items.length > 0}
            />

            {items.length > 0 && (
              <ImageCardList
                items={items}
                separatePdfs={options.separatePdfs}
                batchIndex={options.batchIndex}
                onMove={handleMove}
                onRemove={handleRemove}
                onClearAll={handleClearAll}
                onRename={handleRename}
              />
            )}
          </section>

          {/* Right column: Settings panel */}
          <div className="lg:col-span-4">
            <SettingsPanel
              imageCount={items.length}
              options={options}
              onChange={handleOptionsChange}
              onConvert={handleConvert}
              isConverting={isConverting}
              progress={progress}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200/70 bg-white/60 py-4 text-center text-xs text-slate-400">
        All conversions happen privately on your device — no images are uploaded
        to a server.
      </footer>

      {results && (
        <ResultsModal
          pdfs={results}
          zipBaseName={zipBaseName}
          onClose={handleCloseResults}
        />
      )}
    </div>
  );
}
