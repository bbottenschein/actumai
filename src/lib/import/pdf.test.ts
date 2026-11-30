import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { normalizePage, pdfToPages, withPageMarkers } from "./pdf";

describe("pdfToPages", () => {
  it("liest den Beispielvertrag seitenweise, § 5 steht auf Seite 4", async () => {
    const bytes = new Uint8Array(readFileSync("fixtures/contracts/Verwaltervertrag_Sonnenhof12_v2.pdf"));
    const { seiten } = await pdfToPages(bytes);
    expect(seiten).toHaveLength(11);
    expect(seiten[3]).toContain("5.4 Ortstermine außerhalb der Regelbetreuung: 85,00 € netto je Termin.");
    expect(seiten[0]).not.toContain("§ 5");
  });

  it("lehnt Nicht-PDFs verständlich ab", async () => {
    await expect(pdfToPages(new TextEncoder().encode("kein pdf"))).rejects.toThrow("nicht als PDF");
  });
});

describe("normalizePage", () => {
  it("vereinheitlicht Leerraum und löst Silbentrennung auf", () => {
    expect(normalizePage("Verwal-\ntung  erhält\r\n\n\n\n5.1")).toBe("Verwaltung erhält\n\n5.1");
  });
});

describe("withPageMarkers", () => {
  it("nur bei mehreren Seiten", () => {
    expect(withPageMarkers(["a"])).toBe("a");
    expect(withPageMarkers(["a", "b"])).toBe("=== Seite 1 von 2 ===\na\n\n=== Seite 2 von 2 ===\nb");
  });
});
