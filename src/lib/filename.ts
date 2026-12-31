const INVALID_CHARS = /[<>:"/\\|?*\x00-\x1F]+/g;

/**
 * Strips the file extension (e.g. ".jpg", ".png", ".webp") from a filename.
 */
export function stripExtension(name: string): string {
  const trimmed = name.trim();
  const lastDot = trimmed.lastIndexOf(".");
  if (lastDot <= 0) return trimmed;
  return trimmed.slice(0, lastDot);
}

/**
 * Makes a filename safe across Windows, macOS, and Linux without losing readability.
 */
export function sanitizeFileName(raw: string): string {
  return raw
    .replace(INVALID_CHARS, "-")
    .replace(/\s+/g, " ")
    .replace(/-{2,}/g, "-")
    .replace(/^[.\-\s]+|[.\-\s]+$/g, "")
    .slice(0, 120);
}

/**
 * Builds a meaningful base PDF name from an image's original name.
 * Falls back to "document-page-XX" if the original name is missing or unusable.
 */
export function buildMeaningfulBaseName(
  originalName: string,
  fallbackIndex: number
): string {
  const withoutExt = stripExtension(originalName);
  const cleaned = sanitizeFileName(withoutExt);

  // If the name has at least one letter or digit, keep the meaningful original name.
  if (cleaned && /[a-zA-Z0-9]/.test(cleaned)) {
    return cleaned;
  }

  const padded = String(fallbackIndex + 1).padStart(2, "0");
  return `document-page-${padded}`;
}

/**
 * Ensures a list of base names become unique ".pdf" filenames.
 * Example: ["invoice", "invoice", "receipt"] -> ["invoice.pdf", "invoice-2.pdf", "receipt.pdf"]
 */
export function dedupePdfFileNames(baseNames: string[]): string[] {
  const seen = new Map<string, number>();

  return baseNames.map((raw, idx) => {
    const clean = sanitizeFileName(raw.replace(/\.pdf$/i, ""));
    const base = clean || `document-page-${String(idx + 1).padStart(2, "0")}`;
    const key = base.toLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);

    if (count === 1) {
      return `${base}.pdf`;
    }
    return `${base}-${count}.pdf`;
  });
}

/**
 * Builds a meaningful default filename for a combined PDF from the first image name(s).
 * Avoids generic timestamp-only names like "2026-12-31-1400.pdf".
 */
export function buildCombinedBaseName(
  items: { originalName: string; customName: string }[]
): string {
  if (items.length === 0) return "converted-images";

  const first =
    sanitizeFileName(items[0].customName) ||
    buildMeaningfulBaseName(items[0].originalName, 0);

  if (items.length === 1) {
    return first;
  }

  if (items.length === 2) {
    const second =
      sanitizeFileName(items[1].customName) ||
      buildMeaningfulBaseName(items[1].originalName, 1);
    const combined = `${first}-and-${second}`;
    return combined.length <= 80 ? combined : `${first}-and-1-more`;
  }

  return `${first}-and-${items.length - 1}-more`;
}

/**
 * Formats byte size into a compact human-readable string.
 */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / Math.pow(1024, exponent);
  return `${value < 10 && exponent > 0 ? value.toFixed(1) : Math.round(value)} ${
    units[exponent]
  }`;
}

/**
 * Ensures the given string ends with ".pdf" after sanitizing.
 */
export function ensurePdfExtension(name: string, fallback: string): string {
  const cleaned = sanitizeFileName(name.replace(/\.pdf$/i, ""));
  return `${cleaned || fallback}.pdf`;
}
