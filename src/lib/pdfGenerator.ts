import { PDFDocument, PDFImage } from "pdf-lib";
import JSZip from "jszip";
import {
  ConversionOptions,
  GeneratedPdf,
  ImageItem,
  MarginPreset,
  MAX_SEPARATE_PDFS_PER_BATCH,
  Orientation,
  PageSize,
} from "./types";
import {
  buildCombinedBaseName,
  dedupePdfFileNames,
  ensurePdfExtension,
} from "./filename";

const PAGE_DIMENSIONS: Record<Exclude<PageSize, "fit">, [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

const MARGIN_POINTS: Record<MarginPreset, number> = {
  none: 0,
  small: 20,
  normal: 40,
};

/**
 * Converts any browser-supported image file (WebP, GIF, BMP, SVG, etc.) to PNG bytes via Canvas.
 */
async function convertFileToPngBytes(file: File): Promise<Uint8Array> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error(`Could not decode image: ${file.name}`));
      element.src = url;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) {
      throw new Error(`Invalid image dimensions: ${file.name}`);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas context is not available in this browser.");
    }

    // Fill white background so transparent pixels render cleanly on PDF pages.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error(`Failed to convert image: ${file.name}`));
        },
        "image/png",
        1.0
      );
    });

    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function embedImageFile(
  pdfDoc: PDFDocument,
  file: File
): Promise<PDFImage> {
  const mime = file.type.toLowerCase();

  if (mime === "image/jpeg" || mime === "image/jpg") {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return pdfDoc.embedJpg(bytes);
  }

  if (mime === "image/png") {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      return await pdfDoc.embedPng(bytes);
    } catch {
      // Fallback via canvas if PNG encoding is non-standard or mislabeled.
      const pngBytes = await convertFileToPngBytes(file);
      return pdfDoc.embedPng(pngBytes);
    }
  }

  // WebP, GIF, BMP, AVIF, etc. -> convert to PNG bytes first.
  const pngBytes = await convertFileToPngBytes(file);
  return pdfDoc.embedPng(pngBytes);
}

function addImagePage(
  pdfDoc: PDFDocument,
  image: PDFImage,
  pageSize: PageSize,
  orientation: Orientation,
  margin: MarginPreset
) {
  const imgWidth = image.width;
  const imgHeight = image.height;
  const marginPt = MARGIN_POINTS[margin];

  if (pageSize === "fit") {
    const pageWidth = imgWidth + marginPt * 2;
    const pageHeight = imgHeight + marginPt * 2;
    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    page.drawImage(image, {
      x: marginPt,
      y: marginPt,
      width: imgWidth,
      height: imgHeight,
    });
    return;
  }

  const [baseW, baseH] = PAGE_DIMENSIONS[pageSize];
  const isImageLandscape = imgWidth > imgHeight;
  const useLandscape =
    orientation === "landscape" ||
    (orientation === "auto" && isImageLandscape);

  const pageWidth = useLandscape ? baseH : baseW;
  const pageHeight = useLandscape ? baseW : baseH;

  const availW = Math.max(pageWidth - marginPt * 2, 10);
  const availH = Math.max(pageHeight - marginPt * 2, 10);

  const scale = Math.min(availW / imgWidth, availH / imgHeight);
  const drawWidth = imgWidth * scale;
  const drawHeight = imgHeight * scale;
  const drawX = (pageWidth - drawWidth) / 2;
  const drawY = (pageHeight - drawHeight) / 2;

  const page = pdfDoc.addPage([pageWidth, pageHeight]);
  page.drawImage(image, {
    x: drawX,
    y: drawY,
    width: drawWidth,
    height: drawHeight,
  });
}

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Generates either 1 combined PDF or up to 10 separate PDFs for the selected batch.
 */
export async function generatePdfs(
  items: ImageItem[],
  options: ConversionOptions,
  onProgress?: (current: number, total: number) => void
): Promise<GeneratedPdf[]> {
  if (items.length === 0) {
    throw new Error("Please add at least one image first.");
  }

  if (!options.separatePdfs) {
    const pdfDoc = await PDFDocument.create();
    const fallbackName = buildCombinedBaseName(items);
    const fileName = ensurePdfExtension(options.singleFileName, fallbackName);

    pdfDoc.setTitle(fileName.replace(/\.pdf$/i, ""));
    pdfDoc.setProducer("Img2PDF Converter");

    for (let i = 0; i < items.length; i++) {
      onProgress?.(i + 1, items.length);
      const embedded = await embedImageFile(pdfDoc, items[i].file);
      addImagePage(
        pdfDoc,
        embedded,
        options.pageSize,
        options.orientation,
        options.margin
      );
    }

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(pdfBytes)], {
      type: "application/pdf",
    });

    return [
      {
        id: createId(),
        fileName,
        blob,
        url: URL.createObjectURL(blob),
        sizeBytes: blob.size,
        pageCount: items.length,
      },
    ];
  }

  // Separate PDFs mode: strictly enforce max 10 PDFs per batch.
  const start = options.batchIndex * MAX_SEPARATE_PDFS_PER_BATCH;
  const batchItems = items.slice(start, start + MAX_SEPARATE_PDFS_PER_BATCH);

  if (batchItems.length === 0) {
    throw new Error("Selected batch is empty. Please choose another batch.");
  }

  const uniqueNames = dedupePdfFileNames(
    batchItems.map((item) => item.customName || item.originalName)
  );

  const results: GeneratedPdf[] = [];

  for (let i = 0; i < batchItems.length; i++) {
    onProgress?.(i + 1, batchItems.length);
    const item = batchItems[i];
    const fileName = uniqueNames[i];

    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(fileName.replace(/\.pdf$/i, ""));
    pdfDoc.setProducer("Img2PDF Converter");

    const embedded = await embedImageFile(pdfDoc, item.file);
    addImagePage(
      pdfDoc,
      embedded,
      options.pageSize,
      options.orientation,
      options.margin
    );

    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([new Uint8Array(pdfBytes)], {
      type: "application/pdf",
    });

    results.push({
      id: createId(),
      fileName,
      blob,
      url: URL.createObjectURL(blob),
      sizeBytes: blob.size,
      pageCount: 1,
    });
  }

  return results;
}

export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Downloads multiple PDFs one-by-one with a short delay to reduce popup blocking.
 * Capped at MAX_SEPARATE_PDFS_PER_BATCH (10).
 */
export async function downloadPdfsSequentially(
  pdfs: GeneratedPdf[]
): Promise<void> {
  const capped = pdfs.slice(0, MAX_SEPARATE_PDFS_PER_BATCH);
  for (let i = 0; i < capped.length; i++) {
    triggerDownload(capped[i].blob, capped[i].fileName);
    if (i < capped.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }
}

/**
 * Packages generated PDFs into a single ZIP file with a meaningful name.
 */
export async function downloadPdfsAsZip(
  pdfs: GeneratedPdf[],
  zipBaseName: string
): Promise<void> {
  const zip = new JSZip();
  pdfs.forEach((pdf) => {
    zip.file(pdf.fileName, pdf.blob);
  });
  const blob = await zip.generateAsync({ type: "blob" });
  const safeName = zipBaseName.replace(/\.zip$/i, "") || "converted-pdfs";
  triggerDownload(blob, `${safeName}.zip`);
}
