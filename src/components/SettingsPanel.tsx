"use client";

import {
  AlertCircle,
  Check,
  FileOutput,
  Files,
  Loader2,
} from "lucide-react";
import {
  ConversionOptions,
  MarginPreset,
  MAX_SEPARATE_PDFS_PER_BATCH,
  Orientation,
  PageSize,
} from "@/lib/types";

interface SettingsPanelProps {
  imageCount: number;
  options: ConversionOptions;
  onChange: (next: Partial<ConversionOptions>) => void;
  onConvert: () => void;
  isConverting: boolean;
  progress: { current: number; total: number } | null;
}

export function SettingsPanel({
  imageCount,
  options,
  onChange,
  onConvert,
  isConverting,
  progress,
}: SettingsPanelProps) {
  const totalBatches = Math.max(
    1,
    Math.ceil(imageCount / MAX_SEPARATE_PDFS_PER_BATCH)
  );
  const currentBatchStart = options.batchIndex * MAX_SEPARATE_PDFS_PER_BATCH;
  const currentBatchCount = Math.min(
    MAX_SEPARATE_PDFS_PER_BATCH,
    Math.max(0, imageCount - currentBatchStart)
  );

  const hasOverLimit =
    options.separatePdfs && imageCount > MAX_SEPARATE_PDFS_PER_BATCH;

  const buttonLabel = (() => {
    if (isConverting && progress) {
      return `Creating ${progress.current} of ${progress.total}...`;
    }
    if (imageCount === 0) {
      return "Add images to convert";
    }
    if (options.separatePdfs) {
      return currentBatchCount === 1
        ? "Create 1 PDF"
        : `Create ${currentBatchCount} Separate PDFs`;
    }
    return imageCount === 1
      ? "Create 1 PDF (1 page)"
      : `Create 1 PDF (${imageCount} pages)`;
  })();

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-20">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3.5">
        <FileOutput className="h-4 w-4 text-indigo-600" />
        <h2 className="text-sm font-semibold text-slate-900">PDF Settings</h2>
      </div>

      <div className="mt-4 space-y-5">
        {/* One-tick option: Single PDF vs Separate PDFs */}
        <div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40">
            <input
              type="checkbox"
              checked={options.separatePdfs}
              onChange={(e) =>
                onChange({
                  separatePdfs: e.target.checked,
                  batchIndex: 0,
                })
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                <Files className="h-3.5 w-3.5 text-indigo-600" />
                <span>Create separate PDF for each image</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {imageCount === 0
                  ? "Tick to save each page as its own PDF (max 10 at once)."
                  : options.separatePdfs
                  ? `${imageCount} ${
                      imageCount === 1 ? "image" : "images"
                    } → ${currentBatchCount} separate ${
                      currentBatchCount === 1 ? "PDF" : "PDFs"
                    }${
                      hasOverLimit ? " in this batch" : ""
                    } using original names.`
                  : `${imageCount} ${
                      imageCount === 1 ? "image" : "images"
                    } → 1 combined PDF (${imageCount} ${
                      imageCount === 1 ? "page" : "pages"
                    }).`}
              </p>
            </div>
          </label>
        </div>

        {/* Max 10 PDFs at once batch selector */}
        {hasOverLimit && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-900">
                  Max {MAX_SEPARATE_PDFS_PER_BATCH} PDFs at once
                </p>
                <p className="mt-0.5 text-xs text-amber-800/90">
                  Choose a batch below to keep downloads fast and reliable.
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {Array.from({ length: totalBatches }).map((_, idx) => {
                const startNum = idx * MAX_SEPARATE_PDFS_PER_BATCH + 1;
                const endNum = Math.min(
                  (idx + 1) * MAX_SEPARATE_PDFS_PER_BATCH,
                  imageCount
                );
                const active = options.batchIndex === idx;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onChange({ batchIndex: idx })}
                    className={[
                      "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                      active
                        ? "bg-amber-600 text-white"
                        : "border border-amber-300 bg-white text-amber-900 hover:bg-amber-100",
                    ].join(" ")}
                  >
                    {active && <Check className="h-3 w-3" />}
                    <span>
                      Batch {idx + 1} ({startNum}–{endNum})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Output Filename (Single PDF mode) */}
        {!options.separatePdfs ? (
          <div>
            <label
              htmlFor="single-pdf-name"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Output file name
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-100">
              <input
                id="single-pdf-name"
                type="text"
                value={options.singleFileName}
                onChange={(e) => onChange({ singleFileName: e.target.value })}
                placeholder="Using original image name"
                className="w-full min-w-0 bg-transparent text-sm text-slate-900 outline-none"
              />
              <span className="shrink-0 pl-1 text-sm font-medium text-slate-400">
                .pdf
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Auto-named from your original image instead of a date/time stamp.
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
            Separate PDFs automatically use each image&apos;s original file
            name. You can rename any card on the left.
          </div>
        )}

        {/* Page Size */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Page size
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { value: "a4", label: "A4" },
                { value: "letter", label: "Letter" },
                { value: "fit", label: "Fit Image" },
              ] as { value: PageSize; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ pageSize: opt.value })}
                className={[
                  "rounded-lg border px-2 py-2 text-xs font-medium transition-colors",
                  options.pageSize === opt.value
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                ].join(" ")}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Orientation */}
        {options.pageSize !== "fit" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Orientation
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { value: "auto", label: "Auto" },
                  { value: "portrait", label: "Portrait" },
                  { value: "landscape", label: "Landscape" },
                ] as { value: Orientation; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ orientation: opt.value })}
                  className={[
                    "rounded-lg border px-2 py-2 text-xs font-medium transition-colors",
                    options.orientation === opt.value
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                  ].join(" ")}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Margins */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Margin
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { value: "none", label: "None" },
                { value: "small", label: "Small" },
                { value: "normal", label: "Normal" },
              ] as { value: MarginPreset; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ margin: opt.value })}
                className={[
                  "rounded-lg border px-2 py-2 text-xs font-medium transition-colors",
                  options.margin === opt.value
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                ].join(" ")}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Convert CTA */}
        <button
          type="button"
          onClick={onConvert}
          disabled={imageCount === 0 || isConverting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {isConverting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{buttonLabel}</span>
        </button>

        {/* Progress bar */}
        {isConverting && progress && progress.total > 0 && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-200"
              style={{
                width: `${Math.round(
                  (progress.current / progress.total) * 100
                )}%`,
              }}
            />
          </div>
        )}
      </div>
    </aside>
  );
}
