"use client";

import { FileText, ShieldCheck } from "lucide-react";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight text-slate-900">
              Img2PDF
            </h1>
            <p className="text-xs text-slate-500">
              Simple, clean Image to PDF converter
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:flex">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Runs locally in your browser</span>
        </div>
      </div>
    </header>
  );
}
