import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { htmlToText, parseEml } from "./eml";

describe("parseEml", () => {
  it("liest Absender, Betreff, Datum und Text mit Umlauten", async () => {
    const mail = await parseEml(new Uint8Array(readFileSync("fixtures/eml/wasser-im-keller.eml")));
    expect(mail.absender).toBe("Jürgen Müller <bewohnerin@example.org>");
    expect(mail.empfaenger).toBe("DonauHaus Verwaltung <info@example.org>");
    expect(mail.betreff).toBe("Wasser im Keller Sonnenhof 12");
    expect(mail.zeitpunkt.toISOString()).toBe("2026-11-03T07:42:00.000Z");
    expect(mail.text).toContain("im Keller Sonnenhof 12, Haus 12, steht Wasser.");
    expect(mail.text).toContain("Viele Grüße");
  });

  it("nutzt den HTML-Teil, wenn kein Text da ist, und das Ersatzdatum ohne Date-Kopf", async () => {
    const raw = "From: a@example.org\r\nSubject: Test\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n<p>Hallo&nbsp;<b>Welt</b></p><p>Zeile 2</p>";
    const fallback = new Date("2026-11-29T10:00:00Z");
    const mail = await parseEml(new TextEncoder().encode(raw), fallback);
    expect(mail.text).toBe("Hallo Welt\nZeile 2");
    expect(mail.zeitpunkt).toEqual(fallback);
  });

  it("lehnt Unsinn verständlich ab", async () => {
    await expect(parseEml(new Uint8Array([0, 1, 2]))).rejects.toThrow("nicht als E-Mail");
  });
});

describe("htmlToText", () => {
  it("entfernt Skripte und Tags", () => {
    expect(htmlToText("<style>x{}</style><div>A &amp; B</div><script>alert(1)</script>")).toBe("A & B");
  });
});
