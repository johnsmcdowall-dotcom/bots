import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import JSZip from "jszip";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { SITE_URL } from "@/lib/config";

/** The 30 tables at the Elm Tree Social Club, as the zero-padded strings every QR URL/order uses. */
export const TABLE_NUMBERS: string[] = Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, "0"));

/** Where a given table's QR code should send a customer — the menu, pre-tagged with its table and the club pickup banner. */
export function tableMenuUrl(tableNumber: string): string {
  return `${SITE_URL}/menu?table=${tableNumber}&from=club`;
}

// Sampled from the real trailer (warm ivory body, black framework and the
// oval logo's own black) rather than the website's burnt-red/Napoli-blue
// accent colours — the printed card is meant to match the physical trailer
// first, the site second.
const BRAND = {
  ivory: rgb(0xf2 / 255, 0xe6 / 255, 0xcf / 255),
  black: rgb(0x0b / 255, 0x0b / 255, 0x0b / 255),
  charSoft: rgb(0x3d / 255, 0x33 / 255, 0x2c / 255),
  white: rgb(1, 1, 1),
  flagGreen: rgb(0x3f / 255, 0x4f / 255, 0x36 / 255),
  flagRed: rgb(0xb7 / 255, 0x3a / 255, 0x2a / 255),
};

export async function generateQrPngBuffer(tableNumber: string): Promise<Buffer> {
  return QRCode.toBuffer(tableMenuUrl(tableNumber), {
    type: "png",
    width: 600,
    margin: 2,
    // Pure white/black, not the card's ivory — highest-contrast quiet zone
    // for the most reliable scan regardless of what it's printed or shown on.
    color: { dark: "#0b0b0b", light: "#ffffff" },
  });
}

export async function generateQrDataUrl(tableNumber: string): Promise<string> {
  return QRCode.toDataURL(tableMenuUrl(tableNumber), {
    width: 300,
    margin: 2,
    color: { dark: "#0b0b0b", light: "#ffffff" },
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

// Each path below is a literal, not built from a variable, on purpose —
// Next's file tracer can only scope a deployment to the exact files a
// dynamic `readFile` call might reach when it can see the path statically.
// A helper that took `relativePath` as a parameter made every one of these
// look reachable from anywhere under the project root, so Turbopack traced
// (and would have shipped) the *entire* repo, public/ included, into this
// route's server bundle.
function loadFont(name: "PlayfairDisplay-Bold" | "EBGaramond-Regular" | "EBGaramond-Bold"): Promise<Buffer> {
  switch (name) {
    case "PlayfairDisplay-Bold":
      return readFile(path.join(process.cwd(), "src/assets/fonts/PlayfairDisplay-Bold.ttf"));
    case "EBGaramond-Regular":
      return readFile(path.join(process.cwd(), "src/assets/fonts/EBGaramond-Regular.ttf"));
    case "EBGaramond-Bold":
      return readFile(path.join(process.cwd(), "src/assets/fonts/EBGaramond-Bold.ttf"));
  }
}

function loadLogo(): Promise<Buffer> {
  return readFile(path.join(process.cwd(), "public/images/brand/piccolo-logo.png"));
}

function centeredText(
  page: PDFPage,
  text: string,
  opts: { y: number; size: number; font: PDFFont; color: ReturnType<typeof rgb>; pageWidth: number; charSpacing?: number }
) {
  // pdf-lib has no built-in letter-spacing, so a tracked caption is laid out
  // one character at a time, spaced manually, then centred as a whole.
  const spacing = opts.charSpacing ?? 0;
  const naturalWidth = opts.font.widthOfTextAtSize(text, opts.size);
  const totalWidth = naturalWidth + spacing * Math.max(text.length - 1, 0);
  let x = (opts.pageWidth - totalWidth) / 2;
  for (const char of text) {
    page.drawText(char, { x, y: opts.y, size: opts.size, font: opts.font, color: opts.color });
    x += opts.font.widthOfTextAtSize(char, opts.size) + spacing;
  }
}

/** The thin green/white/red pinstripe along the trailer's own bottom edge and inside the oval logo — used sparingly, as a frame accent, never as a fill. */
function drawFlagStripe(page: PDFPage, x: number, y: number, width: number, height: number) {
  const third = width / 3;
  page.drawRectangle({ x, y, width: third, height, color: BRAND.flagGreen });
  page.drawRectangle({ x: x + third, y, width: third, height, color: BRAND.white });
  page.drawRectangle({ x: x + third * 2, y, width: third, height, color: BRAND.flagRed });
}

/**
 * One print-ready A5 card per table (420 x 595pt), designed to match the
 * real trailer and its oval signage — not a generic takeaway flyer: warm
 * ivory ground, black rule-work, the real logo asset embedded as-is, and
 * the Italian tricolour used only as a thin accent stripe (as it actually
 * appears on the trailer and inside the logo), never as a background.
 * Playfair Display + EB Garamond stand in for the oven-badge's own vintage
 * lettering — both open-licensed Google Fonts, embedded directly so the
 * PDF needs nothing at print time.
 */
export async function generateQrPdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);

  const [displayBold, bodyRegular, bodyBold, logoBytes] = await Promise.all([
    loadFont("PlayfairDisplay-Bold"),
    loadFont("EBGaramond-Regular"),
    loadFont("EBGaramond-Bold"),
    loadLogo(),
  ]);

  const display = await pdf.embedFont(displayBold);
  const regular = await pdf.embedFont(bodyRegular);
  const bold = await pdf.embedFont(bodyBold);
  const logo = await pdf.embedPng(logoBytes);

  const PAGE_W = 420;
  const PAGE_H = 595;
  const MARGIN = 28;

  for (const table of TABLE_NUMBERS) {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: BRAND.ivory });

    // Double-rule border, echoing the logo's own concentric rings.
    page.drawRectangle({
      x: MARGIN,
      y: MARGIN,
      width: PAGE_W - MARGIN * 2,
      height: PAGE_H - MARGIN * 2,
      borderColor: BRAND.black,
      borderWidth: 1.5,
    });
    page.drawRectangle({
      x: MARGIN + 5,
      y: MARGIN + 5,
      width: PAGE_W - (MARGIN + 5) * 2,
      height: PAGE_H - (MARGIN + 5) * 2,
      borderColor: BRAND.black,
      borderWidth: 0.5,
    });

    const innerX = MARGIN + 16;
    const innerW = PAGE_W - innerX * 2;

    // Single top-down cursor for every element below, so nothing is ever
    // positioned from a fixed offset that the cascade above it could run
    // into — each block consumes exactly the height it needs and hands the
    // next one a fresh y. (The whole card's content is budgeted to this
    // cursor on purpose — see the sum check in qr-codes.test.ts.)
    let y = PAGE_H - MARGIN - 16;

    // Top tricolour accent, just inside the border.
    drawFlagStripe(page, innerX, y - 4, innerW, 4);
    y -= 4 + 14;

    // Logo medallion — the real supplied badge, used as-is rather than
    // recreated, exactly as it appears on the trailer itself.
    const logoSize = 108;
    page.drawImage(logo, { x: (PAGE_W - logoSize) / 2, y: y - logoSize, width: logoSize, height: logoSize });
    y -= logoSize + 12;

    centeredText(page, "AUTHENTIC ARTISAN PIZZA", { y, size: 11, font: bold, color: BRAND.charSoft, pageWidth: PAGE_W, charSpacing: 2.2 });
    y -= 18;

    page.drawLine({ start: { x: innerX + 70, y }, end: { x: PAGE_W - innerX - 70, y }, thickness: 0.75, color: BRAND.black });
    y -= 24;

    const tableLine = `TABLE ${table}`;
    const tableLineWidth = display.widthOfTextAtSize(tableLine, 30);
    page.drawText(tableLine, { x: (PAGE_W - tableLineWidth) / 2, y, size: 30, font: display, color: BRAND.black });
    y -= 16;

    page.drawLine({ start: { x: innerX + 70, y }, end: { x: PAGE_W - innerX - 70, y }, thickness: 0.75, color: BRAND.black });
    y -= 16;

    // QR code on its own pure-white card for maximum, reliable contrast.
    const qrSize = 146;
    const qrPad = 11;
    const qrX = (PAGE_W - qrSize) / 2;
    const qrBoxTop = y;
    const qrY = qrBoxTop - qrPad - qrSize;
    page.drawRectangle({
      x: qrX - qrPad,
      y: qrY - qrPad,
      width: qrSize + qrPad * 2,
      height: qrSize + qrPad * 2,
      color: BRAND.white,
      borderColor: BRAND.black,
      borderWidth: 1,
    });
    const qrPng = await pdf.embedPng(await generateQrPngBuffer(table));
    page.drawImage(qrPng, { x: qrX, y: qrY, width: qrSize, height: qrSize });
    y = qrY - qrPad - 14;

    // Instructions — the exact wording requested, each its own line, in the
    // same vintage serif as the body of a traditional Italian menu board.
    const instructionLines = ["SCAN TO VIEW OUR MENU", "ORDER FROM YOUR TABLE", "PAY ONLINE OR CASH ON COLLECTION"];
    for (const line of instructionLines) {
      centeredText(page, line, { y, size: 9.5, font: bold, color: BRAND.black, pageWidth: PAGE_W, charSpacing: 0.4 });
      y -= 13;
    }

    y -= 6;
    const noteLines = ["We'll text you when your order is ready.", "Collect from our pizza trailer outside."];
    for (const line of noteLines) {
      const w = regular.widthOfTextAtSize(line, 9.5);
      page.drawText(line, { x: (PAGE_W - w) / 2, y, size: 9.5, font: regular, color: BRAND.charSoft });
      y -= 12;
    }

    y -= 8;
    // Bottom tricolour accent, mirroring the top one.
    drawFlagStripe(page, innerX, y, innerW, 4);
    y -= 4 + 12;

    const url = "piccolopizzeria.co.uk";
    const urlWidth = regular.widthOfTextAtSize(url, 9);
    page.drawText(url, { x: (PAGE_W - urlWidth) / 2, y, size: 9, font: regular, color: BRAND.charSoft });

    // Self-check: every element above is budgeted against MARGIN purely by
    // arithmetic, so a future wording/size tweak that overflows the card
    // fails loudly here instead of silently overlapping the border.
    if (y < MARGIN + 4) {
      throw new Error(`QR card layout overflow: content reached y=${y.toFixed(1)}, below the ${MARGIN}pt margin`);
    }
  }

  return pdf.save();
}
