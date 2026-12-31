"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileArchive,
  FileText,
  Loader2,
  X,
} from "lucide-react";
import { GeneratedPdf } from "@/lib/types";
import { formatBytes } from "@/lib/filename";
import {
  downloadPdfsAsZip,
  downloadPdfsSequentially,
  triggerDownload,
} from "@/lib/pdfGenerator";

interface ResultsModalProps {
  pdfs: GeneratedPdf[];
  zipBaseName: string;
  onClose: () => void;
}

export function ResultsModal({
  pdfs,
  zipBaseName,
  onClose,
}: ResultsModalProps) {
  const [isZipping, setIsZipping] = useState(false);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);

  const handleZipDownload = async () => {
    setIsZipping(true);
    try {
      await downloadPdfsAsZip(pdfs, zipBaseName);
    } finally {
      setIsZipping(false);
    }
  };

  const handleDownloadAll = async () => {
    setIsDownloadingAll(true);
    try {
      await downloadPdfsSequentially(pdfs);
    } finally {
      setIsDownloadingAll(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Converted PDF files"
    >
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {pdfs.length === 1
                  ? "Your PDF is ready"
                  : `${pdfs.length} PDFs are ready`}
              </h3>
              <p className="text-xs text-slate-500">
                {pdfs.length === 1
                  ? "Preview or download your file below."
                  : "Download individually, all at once, or together as a ZIP."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* File list */}
        <div className="flex-1 space-y-2 overflow-y-auto px-6 py-4">
          {pdfs.map((pdf) => (
            <div
              key={pdf.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {pdf.fileName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {pdf.pageCount} {pdf.pageCount === 1 ? "page" : "pages"} •{" "}
                    {formatBytes(pdf.sizeBytes)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <a
                  href={pdf.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Preview PDF in new tab"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Preview</span>
                </a>
                <button
                  type="button"
                  onClick={() => triggerDownload(pdf.blob, pdf.fileName)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
          >
            Done
          </button>

          {pdfs.length > 1 && (
            <>
              <button
                type="button"
                onClick={handleDownloadAll}
                disabled={isDownloadingAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:opacity-60"
              >
                {isDownloadingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Download All ({pdfs.length})
              </button>

              <button
                type="button"
                onClick={handleZipDownload}
                disabled={isZipping}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
              >
                {isZipping ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileArchive className="h-3.5 w-3.5" />
                )}
                Download as ZIP
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
