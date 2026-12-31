# Img2PDF — Next.js Image to PDF Converter

A clean, fast, privacy-friendly **Image to PDF** web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **pdf-lib**, and **JSZip**. All image conversion happens right inside your browser—nothing is uploaded to a server.

## Features

- **Simple, easy-to-navigate UI** with drag-and-drop upload, thumbnail previews, and responsive layout.
- **One-tick Single vs. Separate PDF option**:
  - Unchecked: Merge all selected images into **1 combined PDF** (e.g., 3 images → 1 PDF with 3 pages).
  - Checked: Export **each image as its own separate PDF** (e.g., 3 images → 3 separate PDFs).
- **Max 10 PDFs at once (Batch mode)**:
  - When converting more than 10 images into separate PDFs, the app automatically splits them into batches of **up to 10 PDFs per run** so downloads remain reliable and fast.
  - Download individually, all at once, or bundled together as a **ZIP archive**.
- **Meaningful Original Filenames**:
  - Uses each image's original filename (without date/time timestamps), e.g. `invoice-scan.jpg` → `invoice-scan.pdf`.
  - Automatically handles duplicate names (`invoice-scan-2.pdf`) and provides sensible fallbacks (`document-page-01.pdf`) if an image has no usable name.
  - Edit filenames directly on each image card (in Separate mode) or in the Settings panel (in Combined mode).
- **Flexible Page Layout**:
  - Page size: **A4**, **Letter**, or **Fit to Image**
  - Orientation: **Auto** (matches each image), **Portrait**, or **Landscape**
  - Margins: **None**, **Small**, or **Normal**
- **Drag-and-drop & Arrow Reordering** for setting the exact page sequence.
- **Broad Image Format Support**: JPG, PNG, WebP, GIF, BMP (non-JPEG/PNG images are converted cleanly via HTML Canvas before embedding).

## Getting Started

1. Extract the zip file and navigate into the project folder:
   ```bash
   cd image-to-pdf-nextjs
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/
│   ├── globals.css          # Tailwind base styles
│   ├── layout.tsx           # Root layout & Inter font
│   └── page.tsx             # Main converter page
├── components/
│   ├── Header.tsx           # App header
│   ├── UploadZone.tsx       # Drag-and-drop file picker
│   ├── ImageCardList.tsx    # Image previews, reorder & rename controls
│   ├── SettingsPanel.tsx    # Separate PDF tick, max-10 batch selector & layout options
│   └── ResultsModal.tsx     # Preview, individual, Download All & ZIP download
└── lib/
    ├── filename.ts          # Meaningful filename & deduplication helpers
    ├── pdfGenerator.ts      # Client-side PDF & ZIP generation (pdf-lib + JSZip)
    └── types.ts             # Shared TypeScript interfaces & batch limit constant
```
