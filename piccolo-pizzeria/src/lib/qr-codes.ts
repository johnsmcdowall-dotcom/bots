import "server-only";
import QRCode from "qrcode";
import JSZip from "jszip";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { SITE_URL } from "@/lib/config";

/** The 30 tables at the Elm Tree Social Club, as the zero-padded strings every QR URL/order uses. */
export const TABLE_NUMBERS: string[] = Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, "0"));

/** Where a given table's QR code should send a customer — the menu, pre-tagged with its table and the club pickup banner. */
export function tableMenuUrl(tableNumber: string): string {
  return `${SITE_URL}/menu?table=${tableNumber}&from=club`;
}

// Matches the site's own brand tokens (src/app/globals.css) so the printed
// cards and the on-screen QR previews feel like the same product as the
// website, not a bolted-on extra.
const BRAND = {
  char900: rgb(0x0b / 255, 0x0b / 255, 0x0b / 255),
  cream50: rgb(0xfa / 255, 0xf5 / 255, 0xea / 255),
  cream100: rgb(0xf2 / 255, 0xe6 / 255, 0xcf / 255),
  fire500: rgb(0xb7 / 255, 0x3a / 255, 0x2a / 255),
  char500: rgb(0x6b / 255, 0x59 / 255, 0x4c / 255),
};

export async function generateQrPngBuffer(tableNumber: string): Promise<Buffer> {
  return QRCode.toBuffer(tableMenuUrl(tableNumber), {
    type: "png",
    width: 600,
    margin: 2,
    color: { dark: "#0b0b0b", light: "#faf5ea" },
  });
}

export async function generateQrDataUrl(tableNumber: string): Promise<string> {
  return QRCode.toDataURL(tableMenuUrl(tableNumber), {
    width: 300,
    margin: 2,
    color: { dark: "#0b0b0b", light: "#faf5ea" },
  });
}

/** A ZIP of all 30 table QR codes as individually-named PNGs, for a one-click "download everything" from the admin page. */
export async function generateAllQrZip(): Promise<Buffer> {
  const zip = new JSZip();
  await Promise.all(
    TABLE_NUMBERS.map(async (table) => {
      zip.file(`piccolo-table-${table}.png`, await generateQrPngBuffer(table));
    })
  );
  return zip.generateAsync({ type: "nodebuffer" });
}

/**
 * One print-ready page per table, sized for an A5 table card/stand insert
 * (420 x 595pt). Uses pdf-lib's built-in Helvetica rather than a webfont —
 * no network fetch at generation time, nothing extra to ship — with the
 * site's own colour palette doing the branding work instead of typography.
 */
export async function generateQrPdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);

  const PAGE_W = 420;
  const PAGE_H = 595;

  for (const table of TABLE_NUMBERS) {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: BRAND.cream50 });

    // Header band
    page.drawRectangle({ x: 0, y: PAGE_H - 110, width: PAGE_W, height: 110, color: BRAND.char900 });
    page.drawText("PICCOLO PIZZERIA", {
      x: 40,
      y: PAGE_H - 55,
      size: 24,
      font: bold,
      color: BRAND.cream50,
    });
    page.drawText("AUTHENTIC ARTISAN PIZZA", {
      x: 40,
      y: PAGE_H - 78,
      size: 10,
      font: regular,
      color: BRAND.cream100,
    });

    // Table number
    const tableLabel = `TABLE ${table}`;
    const tableLabelWidth = bold.widthOfTextAtSize(tableLabel, 30);
    page.drawText(tableLabel, {
      x: (PAGE_W - tableLabelWidth) / 2,
      y: PAGE_H - 160,
      size: 30,
      font: bold,
      color: BRAND.fire500,
    });

    // QR code, centred, with its own white quiet-zone card for contrast against the cream page.
    const qrSize = 230;
    const qrX = (PAGE_W - qrSize) / 2;
    const qrY = PAGE_H - 160 - 30 - qrSize;
    page.drawRectangle({
      x: qrX - 14,
      y: qrY - 14,
      width: qrSize + 28,
      height: qrSize + 28,
      color: rgb(1, 1, 1),
      borderColor: BRAND.char500,
      borderWidth: 1,
    });
    const qrPng = await pdf.embedPng(await generateQrPngBuffer(table));
    page.drawImage(qrPng, { x: qrX, y: qrY, width: qrSize, height: qrSize });

    // Instructions
    const instructions = "SCAN  ·  ORDER  ·  PAY  ·  COLLECT";
    const instructionsWidth = bold.widthOfTextAtSize(instructions, 14);
    page.drawText(instructions, {
      x: (PAGE_W - instructionsWidth) / 2,
      y: qrY - 40,
      size: 14,
      font: bold,
      color: BRAND.char900,
    });

    const lines = [
      "Scan to view our menu, order and pay.",
      "We'll text you when your order is ready.",
      "Collect from our pizza trailer outside.",
    ];
    lines.forEach((line, i) => {
      const w = regular.widthOfTextAtSize(line, 11);
      page.drawText(line, { x: (PAGE_W - w) / 2, y: qrY - 65 - i * 16, size: 11, font: regular, color: BRAND.char500 });
    });

    const thanks = "Thank you for supporting Piccolo Pizzeria";
    const thanksWidth = regular.widthOfTextAtSize(thanks, 9);
    page.drawText(thanks, { x: (PAGE_W - thanksWidth) / 2, y: 30, size: 9, font: regular, color: BRAND.char500 });
  }

  return pdf.save();
}
