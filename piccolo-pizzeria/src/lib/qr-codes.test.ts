import { describe, expect, it } from "vitest";
import { TABLE_NUMBERS, tableMenuUrl, generateQrDataUrl, generateAllQrZip, generateQrPdf } from "./qr-codes";

describe("TABLE_NUMBERS", () => {
  it("is exactly 01 through 30, zero-padded", () => {
    expect(TABLE_NUMBERS).toHaveLength(30);
    expect(TABLE_NUMBERS[0]).toBe("01");
    expect(TABLE_NUMBERS[29]).toBe("30");
  });
});

describe("tableMenuUrl", () => {
  it("tags the menu with the table and the club pickup banner", () => {
    expect(tableMenuUrl("07")).toMatch(/\/menu\?table=07&from=club$/);
  });
});

describe("generateQrDataUrl", () => {
  it("produces a valid PNG data URL", async () => {
    const dataUrl = await generateQrDataUrl("01");
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });
});

describe("generateAllQrZip", () => {
  it("bundles exactly 30 named PNGs", async () => {
    const zipBuffer = await generateAllQrZip();
    // ZIP local file header signature.
    expect(zipBuffer.subarray(0, 4).toString("hex")).toBe("504b0304");

    const JSZip = (await import("jszip")).default;
    const zip = await JSZip.loadAsync(zipBuffer);
    const names = Object.keys(zip.files).sort();
    expect(names).toHaveLength(30);
    expect(names[0]).toBe("piccolo-table-01.png");
    expect(names[29]).toBe("piccolo-table-30.png");
  }, 20_000);
});

describe("generateQrPdf", () => {
  it("produces a 31-page PDF: one fold/print instructions page, then 30 table tent cards", async () => {
    const pdfBytes = await generateQrPdf();
    expect(Buffer.from(pdfBytes.subarray(0, 5)).toString("ascii")).toBe("%PDF-");

    const { PDFDocument } = await import("pdf-lib");
    const doc = await PDFDocument.load(pdfBytes);
    expect(doc.getPageCount()).toBe(31);

    // Each table page is a small A6 sheet (105 x 148mm), not the old A5 poster.
    const firstTablePage = doc.getPage(1);
    const { width, height } = firstTablePage.getSize();
    expect(width).toBeCloseTo((105 * 72) / 25.4, 0);
    expect(height).toBeCloseTo((148 * 72) / 25.4, 0);
  }, 20_000);
});
