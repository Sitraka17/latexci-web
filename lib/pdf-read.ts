/**
 * lib/pdf-read.ts: a PDF as text runs, with pdf.js.
 *
 * pdf.js is served unmodified from public/vendor/pdfjs/ (kept identical to the
 * npm package by a test) and imported at run time by the ATS checker only, so
 * it is in no bundle, neither the pages' nor the Worker's.
 */
import type { PdfText, TextRun } from "@/lib/ats-check";

export const PDFJS_VERSION = "6.5.438";
export const PDFJS_DIR = `/vendor/pdfjs/${PDFJS_VERSION}`;
export const MAX_PDF_BYTES = 10 * 1024 * 1024;
export const MAX_PDF_PAGES = 10;

/** The part of pdf.js used here. */
interface PdfPage {
  getTextContent(o: object): Promise<{ items: object[] }>;
  getOperatorList(): Promise<unknown>;
  getAnnotations(): Promise<{ url?: string; unsafeUrl?: string }[]>;
  commonObjs: { has(id: string): boolean; get(id: string): { name?: string } | null };
}
interface PdfDocument {
  numPages: number;
  getPage(n: number): Promise<PdfPage>;
  getMetadata(): Promise<{ info: object }>;
}
export interface PdfJs {
  getDocument(o: object): { promise: Promise<PdfDocument>; destroy(): Promise<void> };
  GlobalWorkerOptions: { workerSrc: string };
}

interface Item { str: string; transform: number[]; width: number; fontName: string; hasEOL: boolean }

export async function readPdf(pdfjs: PdfJs, data: Uint8Array): Promise<PdfText> {
  const task = pdfjs.getDocument({
    data,
    // Text only: no font is added to the page. The extra properties hold the font names.
    disableFontFace: true, fontExtraProperties: true, verbosity: 0,
  });
  try {
    const doc = await task.promise;
    const pages: PdfText["pages"] = [];
    for (let n = 1; n <= Math.min(doc.numPages, MAX_PDF_PAGES); n++) {
      const page = await doc.getPage(n);
      // Characters as stored: normalising would hide split accents and ligatures.
      const { items } = await page.getTextContent({ disableNormalization: true });
      // Font names arrive with the drawing operators; without them the text still reads.
      await page.getOperatorList().catch(() => null);
      const fontName = (id: string) => (page.commonObjs.has(id) ? page.commonObjs.get(id)?.name ?? "" : "");
      const runs: TextRun[] = (items as Item[]).filter((i) => typeof i.str === "string").map((i) => ({
        s: i.str, x: i.transform[4], y: i.transform[5], w: i.width,
        size: Math.hypot(i.transform[2], i.transform[3]), font: fontName(i.fontName), eol: i.hasEOL,
      }));
      const links = (await page.getAnnotations()).map((a) => a.url ?? a.unsafeUrl ?? "").filter(Boolean);
      pages.push({ runs, links });
    }
    const info = (await doc.getMetadata()).info as Record<string, unknown>;
    const str = (k: string) => (typeof info[k] === "string" ? info[k] : "");
    return { pages, pageCount: doc.numPages, title: str("Title"), producer: str("Producer"), creator: str("Creator") };
  } finally {
    await task.destroy();
  }
}
