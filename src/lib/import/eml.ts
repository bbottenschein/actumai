import PostalMime from "postal-mime";

export const MAX_EML_BYTES = 2 * 1024 * 1024;

export type ParsedMail = {
  zeitpunkt: Date;
  absender: string;
  empfaenger: string;
  betreff: string;
  text: string;
};

type Addr = { name?: string; address?: string; group?: Addr[] };

function addrText(a: Addr | undefined): string {
  if (!a) return "";
  if (a.group) return a.group.map(addrText).filter(Boolean).join(", ");
  if (a.name && a.address) return `${a.name} <${a.address}>`;
  return a.name || a.address || "";
}

/** HTML grob in Text umwandeln (nur als Ersatz, wenn die Mail keinen Textteil hat). */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Liest eine .eml-Datei. Anhänge werden ignoriert, der Text auf 20.000 Zeichen begrenzt. */
export async function parseEml(bytes: Uint8Array, fallbackDate = new Date()): Promise<ParsedMail> {
  if (bytes.byteLength > MAX_EML_BYTES) throw new Error("Die E-Mail ist größer als 2 MB.");
  let mail;
  try {
    mail = await PostalMime.parse(bytes, { attachmentEncoding: "arraybuffer" });
  } catch {
    throw new Error("Die Datei ließ sich nicht als E-Mail lesen.");
  }
  const date = mail.date ? new Date(mail.date) : null;
  const text = (mail.text?.trim() || (mail.html ? htmlToText(mail.html) : "")).slice(0, 20000);
  // Ohne Absender und Betreff ist es keine E-Mail (postal-mime liest sonst beliebige Bytes als Text).
  if (!mail.from && !mail.subject) throw new Error("Die Datei ließ sich nicht als E-Mail lesen.");
  return {
    zeitpunkt: date && !Number.isNaN(date.getTime()) ? date : fallbackDate,
    absender: addrText(mail.from as Addr | undefined),
    empfaenger: (mail.to as Addr[] | undefined)?.map(addrText).filter(Boolean).join(", ") ?? "",
    betreff: mail.subject?.trim() ?? "",
    text,
  };
}
