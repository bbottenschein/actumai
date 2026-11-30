import { extractText, getDocumentProxy } from "unpdf";

export const MAX_PDF_BYTES = 4 * 1024 * 1024; // Vercel nimmt höchstens ~4,5 MB pro Anfrage an
export const MAX_PDF_PAGES = 200;

export type PdfText = { seiten: string[] };

/** Text je Seite eines PDFs. Wirft eine verständliche Fehlermeldung bei Scans oder kaputten Dateien. */
export async function pdfToPages(bytes: Uint8Array): Promise<PdfText> {
  if (bytes.byteLength > MAX_PDF_BYTES) throw new Error("Die PDF ist größer als 4 MB.");
  let pdf;
  try {
    pdf = await getDocumentProxy(bytes);
  } catch {
    throw new Error("Die Datei ließ sich nicht als PDF lesen.");
  }
  if (pdf.numPages > MAX_PDF_PAGES) throw new Error(`Die PDF hat mehr als ${MAX_PDF_PAGES} Seiten.`);
  const { text } = await extractText(pdf, { mergePages: false });
  const seiten = text.map(normalizePage);
  if (seiten.join("").trim().length < 20) {
    throw new Error("Die PDF enthält keinen lesbaren Text (eingescannt?). Bitte den Vertragstext einfügen.");
  }
  return { seiten };
}

/** Leerzeichen und Zeilenumbrüche vereinheitlichen, Silbentrennung am Zeilenende auflösen. */
export function normalizePage(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Volltext mit Seitenmarken – so sieht die KI, auf welcher Seite eine Klausel steht. */
export function withPageMarkers(seiten: string[]): string {
  if (seiten.length <= 1) return seiten[0] ?? "";
  return seiten.map((s, i) => `=== Seite ${i + 1} von ${seiten.length} ===\n${s}`).join("\n\n");
}
