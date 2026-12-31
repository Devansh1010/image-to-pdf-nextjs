export interface ImageItem {
  id: string;
  file: File;
  originalName: string;
  customName: string;
  previewUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
}

export type PageSize = "a4" | "letter" | "fit";
export type Orientation = "auto" | "portrait" | "landscape";
export type MarginPreset = "none" | "small" | "normal";

export interface ConversionOptions {
  separatePdfs: boolean;
  pageSize: PageSize;
  orientation: Orientation;
  margin: MarginPreset;
  singleFileName: string;
  /** Which batch of up to MAX_SEPARATE_PDFS_PER_BATCH to generate (0-based). */
  batchIndex: number;
}

export interface GeneratedPdf {
  id: string;
  fileName: string;
  blob: Blob;
  url: string;
  sizeBytes: number;
  pageCount: number;
}

export const MAX_SEPARATE_PDFS_PER_BATCH = 10;
