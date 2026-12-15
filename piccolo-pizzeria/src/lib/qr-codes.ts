import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import JSZip from "jszip";
import { PDFDocument, degrees, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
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

const MM = 72 / 25.4; // PDF points per millimetre.

/** A6 flat sheet (105 x 148mm), folded across its own horizontal centre into two 105 x 74mm faces. */
const PAGE_W = 105 * MM;
const PAGE_H = 148 * MM;
const PANEL_H = PAGE_H / 2; // 74mm — the standing card's height, per table.
const PANEL_MARGIN = 3 * MM;

type TentFonts = { display: PDFFont; regular: PDFFont; bold: PDFFont };

/**
 * A folded table tent isn't two independent cards glued back to back — it's
 * one sheet, and the crease becomes its ridge once stood up, with each half
 * sloping outward and down to its own outer edge resting on the table. Lay
 * out a face as if it were the bottom half (fold at the top of the sheet,
 * outer edge at the bottom — ordinary, unrotated page coordinates) and it
 * reads correctly, right side up, to whoever is standing in front of it.
 *
 * The *top* half of the sheet is physically the same shape, but it faces
 * the opposite way round the table. Printing it with that same "upright"
 * content, merely shifted up the page, draws content that's upside down
 * once folded — the ridge is at the *bottom* of that half's own region, so
 * "ascenders toward the ridge" there means ascenders pointing away from the
 * page's own up, i.e. the whole face needs to be rotated 180° within its
 * region, not just repositioned. (This is exactly why print-shop table-tent
 * templates ship with one half of the flat artwork upside down — it isn't
 * an error in their file, it's what makes the folded card read right side
 * up on both sides.)
 *
 * `panelDrawing` below is the one escape hatch for that: every element is
 * authored once, in simple "bottom half" coordinates (y=0 at the outer
 * edge, y=PANEL_H at the fold), and this wrapper silently rotates it 180°
 * about the panel's own centre when `flip` is true.
 */
function panelDrawing(page: PDFPage, baseY: number, flip: boolean) {
  const centerX = PAGE_W / 2;
  const centerY = baseY + PANEL_H / 2;
  const anchor = (x: number, yLocal: number) => {
    const y = baseY + yLocal;
    return flip ? { x: 2 * centerX - x, y: 2 * centerY - y, rotate: degrees(180) } : { x, y, rotate: degrees(0) };
  };

  return {
    text(str: string, x: number, yLocal: number, opts: { size: number; font: PDFFont; color: ReturnType<typeof rgb> }) {
      const a = anchor(x, yLocal);
      page.drawText(str, { x: a.x, y: a.y, size: opts.size, font: opts.font, color: opts.color, rotate: a.rotate });
    },
    centeredText(str: string, yLocal: number, opts: { size: number; font: PDFFont; color: ReturnType<typeof rgb>; charSpacing?: number }) {
      // Tracked text is laid out one character at a time (pdf-lib has no
      // native letter-spacing) at its natural, unflipped position, then the
      // *whole run* is flipped as a block — flipping character-by-character
      // would also reverse the character order.
      const spacing = opts.charSpacing ?? 0;
      const naturalWidth = opts.font.widthOfTextAtSize(str, opts.size);
      const totalWidth = naturalWidth + spacing * Math.max(str.length - 1, 0);
      let x = (PAGE_W - totalWidth) / 2;
      for (const char of str) {
        this.text(char, x, yLocal, opts);
        x += opts.font.widthOfTextAtSize(char, opts.size) + spacing;
      }
    },
    image(img: PDFImage, x: number, yLocal: number, width: number, height: number) {
      const a = anchor(x, yLocal);
      page.drawImage(img, { x: a.x, y: a.y, width, height, rotate: a.rotate });
    },
    rect(x: number, yLocal: number, width: number, height: number, opts: { color?: ReturnType<typeof rgb>; borderColor?: ReturnType<typeof rgb>; borderWidth?: number }) {
      const a = anchor(x, yLocal);
      page.drawRectangle({ x: a.x, y: a.y, width, height, rotate: a.rotate, ...opts });
    },
    line(x1: number, y1Local: number, x2: number, y2Local: number, opts: { thickness: number; color: ReturnType<typeof rgb> }) {
      // A line has no "reading direction", so reflecting its two endpoints
      // about the panel's centre is already the full 180° rotation — no
      // separate rotate flag needed.
      const p1 = anchor(x1, y1Local);
      const p2 = anchor(x2, y2Local);
      page.drawLine({ start: { x: p1.x, y: p1.y }, end: { x: p2.x, y: p2.y }, ...opts });
    },
    flagStripe(x: number, yLocal: number, width: number, height: number) {
      const third = width / 3;
      this.rect(x, yLocal, third, height, { color: BRAND.flagGreen });
      this.rect(x + third, yLocal, third, height, { color: BRAND.white });
      this.rect(x + third * 2, yLocal, third, height, { color: BRAND.flagRed });
    },
  };
}

/**
 * One face of the folded tent card — identical content on the top and
 * bottom half of the sheet (same QR, same copy), each authored in plain
 * "bottom half" coordinates via `panelDrawing` above, which takes care of
 * rotating the top half so it reads correctly once folded. `baseY` is the
 * bottom edge of this panel's own region on the page (0 for the lower
 * face, PANEL_H for the upper one).
 */
async function drawTentPanel(
  pdf: PDFDocument,
  page: PDFPage,
  baseY: number,
  isTopPanel: boolean,
  table: string,
  fonts: TentFonts,
  logo: PDFImage
) {
  const d = panelDrawing(page, baseY, isTopPanel);

  const left = PANEL_MARGIN;
  const right = PAGE_W - PANEL_MARGIN;
  const foldY = PANEL_H - PANEL_MARGIN; // inset from the fold (this panel's own "top")
  const outerY = PANEL_MARGIN; // inset from the outer trim edge (this panel's own "bottom")

  // An open-sided bracket, not a closed box: the fold itself is a crease,
  // not a printed edge, so the rule only runs along the three true trim
  // edges of this face.
  d.line(left, foldY, left, outerY, { thickness: 1, color: BRAND.black });
  d.line(right, foldY, right, outerY, { thickness: 1, color: BRAND.black });
  d.line(left, outerY, right, outerY, { thickness: 1, color: BRAND.black });

  // Top-down cursor, measured from the fold (this panel's own "top"), same
  // for every panel regardless of which half of the sheet it ends up on.
  let y = foldY - 0.3;

  // The circular logo already spells out PICCOLO PIZZERIA itself, so the
  // name is not re-set as a second line beneath it — that would be pure
  // repetition. The logo alone is the brand moment — sized up again this
  // round (+10%) and given a touch more breathing room before the
  // tagline; AUTHENTIC ARTISAN PIZZA and SCAN TO ORDER below it are
  // otherwise untouched from the last round.
  const logoSize = 12.1 * MM;
  d.image(logo, (PAGE_W - logoSize) / 2, y - logoSize, logoSize, logoSize);
  y -= logoSize + 8.7;

  d.centeredText("AUTHENTIC ARTISAN PIZZA", y, { size: 5, font: fonts.regular, color: BRAND.charSoft, charSpacing: 1.4 });
  // The clean gap the brand needs from the ordering instruction below it.
  y -= 10.5;

  d.centeredText("SCAN TO ORDER", y, { size: 10.5, font: fonts.display, color: BRAND.black, charSpacing: 1.6 });
  y -= 5.5;

  d.centeredText("Scan the QR code to browse our menu and place your order.", y, {
    size: 4.2,
    font: fonts.regular,
    color: BRAND.charSoft,
    charSpacing: 0.1,
  });
  // Clearance below the sentence's own ascenders before the divider starts
  // — a thin graphic element needs real daylight on both sides of it, not
  // just a baseline-to-baseline gap.
  y -= 5.5;

  // One subtle tricolour accent, as a divider — not a frame or a fill. In
  // its own previous position (directly under the heading) it collided
  // with the sentence's ascenders once that sentence was added here, so
  // it now sits in the one spot proven safe across every earlier round:
  // immediately above the QR, with clear air on both sides.
  const stripeW = 22 * MM;
  d.flagStripe((PAGE_W - stripeW) / 2, y - 0.6, stripeW, 0.6);
  y -= 0.6 + 2.0;

  // The QR is the card's one functional element, sized to the 35-40mm
  // "comfortably scannable" range rather than squeezed to fit whatever is
  // left over — everything else above and below is budgeted around it.
  const qrSize = 35 * MM;
  const qrPad = 1.0 * MM;
  const qrX = (PAGE_W - qrSize) / 2;
  const qrY = y - qrPad - qrSize;
  d.rect(qrX - qrPad, qrY - qrPad, qrSize + qrPad * 2, qrSize + qrPad * 2, { color: BRAND.white, borderColor: BRAND.black, borderWidth: 1 });
  const qrPng = await pdf.embedPng(await generateQrPngBuffer(table));
  d.image(qrPng, qrX, qrY, qrSize, qrSize);
  y = qrY - qrPad - 1.5;

  // Small print — one tracked caps label (an instruction, reads like
  // signage) followed by two plain sentences (reassurance, reads like
  // prose) — matching the exact wording and case given, rather than
  // forcing every line into the same tracked-caps treatment. Sized up
  // very slightly again this round for comfortable readability on a
  // physical card — the leading (the line-to-line rhythm, which is what
  // actually costs vertical budget) is unchanged, only the glyphs
  // themselves are a touch larger.
  d.centeredText("PAY ONLINE OR CASH ON COLLECTION", y - 4.5, { size: 4.5, font: fonts.regular, color: BRAND.charSoft, charSpacing: 0.2 });
  y -= 3.7;
  const footerSentences = ["We'll text you when your order is ready.", "Collect your pizza from our trailer outside."];
  for (const line of footerSentences) {
    d.centeredText(line, y - 4.5, { size: 4.5, font: fonts.regular, color: BRAND.charSoft, charSpacing: 0 });
    y -= 3.7;
  }

  // The web address: the smallest, quietest line on the card, set apart
  // from the operational footer above it rather than merged into it.
  y -= 0.6;
  d.centeredText("Website: piccolopizzeria.co.uk", y - 3.9, { size: 3.9, font: fonts.regular, color: BRAND.charSoft, charSpacing: 0 });
  y -= 3.8;

  // Explicit clearance below the last line's own descenders (the trailing
  // period, the "Y" in PIZZERIA) so they never sit on top of the trim-edge
  // rule — the self-check below only ever measured the cursor, not ink.
  y -= 2.3;

  // Self-check, same purpose as the old poster card's: a future wording or
  // sizing change that no longer fits this much smaller face fails loudly
  // here instead of quietly overlapping the trim edge.
  if (y < outerY) {
    throw new Error(`QR tent card overflow on table ${table}: content reached y=${y.toFixed(1)}, below the ${outerY.toFixed(1)} outer margin`);
  }
}

/** A dashed centre score-line with small fold ticks past each edge — the mark a printer scores and folds along, not part of the branded face. */
function drawFoldLine(page: PDFPage) {
  const y = PANEL_H;
  const dash = 4;
  const gap = 3;
  for (let x = 0; x < PAGE_W; x += dash + gap) {
    page.drawLine({ start: { x, y }, end: { x: Math.min(x + dash, PAGE_W), y }, thickness: 0.75, color: BRAND.charSoft });
  }
  // Short perpendicular ticks just inside each edge, the universal "fold here" mark.
  for (const x of [PANEL_MARGIN / 2, PAGE_W - PANEL_MARGIN / 2]) {
    page.drawLine({ start: { x, y: y - 4 }, end: { x, y: y + 4 }, thickness: 1, color: BRAND.black });
  }
}

/**
 * A single lead page ahead of the 30 table cards, explaining how to print
 * and fold them — plain text plus a small schematic, since this PDF is
 * handed straight to a print shop (or printed at home) with no other
 * instructions attached.
 */
function drawInstructionsPage(pdf: PDFDocument, fonts: TentFonts) {
  const page = pdf.addPage([PAGE_W, PAGE_H]);
  page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: BRAND.ivory });

  let y = PAGE_H - 14 * MM;
  centeredText(page, "PRINTING &", { y, size: 13, font: fonts.display, color: BRAND.black, pageWidth: PAGE_W, charSpacing: 1 });
  y -= 16;
  centeredText(page, "FOLDING INSTRUCTIONS", { y, size: 13, font: fonts.display, color: BRAND.black, pageWidth: PAGE_W, charSpacing: 1 });
  y -= 20;

  const bodyX = 10 * MM;
  const bodyW = PAGE_W - bodyX * 2;
  const lines = [
    "Each table has its own A6 page (105 x 148mm) in this",
    "PDF, one per table, 30 pages in total after this one.",
    "",
    "Print each page single-sided, at actual size (do not",
    "scale to fit). 300 to 350gsm matte or silk card is a good",
    "weight for a card that stands on its own.",
    "",
    "Fold each sheet in half along the centre line marked",
    "below, so it stands up as a tent. Both halves show the",
    "same QR code, so either side of the table can scan it.",
    "",
    "A matte laminate afterwards keeps it wipeable and",
    "spill-resistant for ongoing use on the tables.",
    "",
    "Resolution is 300dpi+ throughout. Pages print to trim with",
    "no bleed needed for one card per sheet. Ask your printer for",
    "3mm bleed and crop marks only if imposing several cards",
    "per larger press sheet.",
  ];
  for (const line of lines) {
    if (line) {
      page.drawText(line, { x: bodyX, y, size: 8.1, font: fonts.regular, color: BRAND.charSoft, maxWidth: bodyW });
    }
    y -= 10.2;
  }

  // Small fold schematic: a card outline with a dashed centre line and an
  // arrow curling round to a little standing tent — the shape in miniature.
  y -= 8;
  const diagW = 46 * MM;
  const diagH = 24 * MM;
  const diagX = (PAGE_W - diagW) / 2;
  const diagTop = y;
  page.drawRectangle({ x: diagX, y: diagTop - diagH, width: diagW, height: diagH, borderColor: BRAND.black, borderWidth: 1 });
  const midY = diagTop - diagH / 2;
  const dash = 3;
  const gap = 2.5;
  for (let x = diagX; x < diagX + diagW; x += dash + gap) {
    page.drawLine({ start: { x, y: midY }, end: { x: Math.min(x + dash, diagX + diagW), y: midY }, thickness: 0.75, color: BRAND.charSoft });
  }
  centeredText(page, "FOLD HERE", { y: midY - 11, size: 5.5, font: fonts.bold, color: BRAND.charSoft, pageWidth: PAGE_W, charSpacing: 0.5 });

  y = diagTop - diagH - 7;
  // The resulting tent, side-on: two strokes meeting at a ridge.
  const tentCx = PAGE_W / 2;
  const tentW = 22 * MM;
  const tentH = 9 * MM;
  page.drawLine({ start: { x: tentCx - tentW / 2, y: y - tentH }, end: { x: tentCx, y }, thickness: 1.5, color: BRAND.black });
  page.drawLine({ start: { x: tentCx, y }, end: { x: tentCx + tentW / 2, y: y - tentH }, thickness: 1.5, color: BRAND.black });
  y -= tentH + 6;
  centeredText(page, "STANDS LIKE THIS", { y, size: 6.5, font: fonts.bold, color: BRAND.black, pageWidth: PAGE_W, charSpacing: 1 });

  drawFlagStripe(page, bodyX, 8 * MM, bodyW, 1.6);
}

/**
 * The 30 printable table tent cards — one A6 sheet per table, folded down
 * the middle into a small self-standing double-sided card (105mm wide,
 * 74mm tall standing), rather than the old full-size poster card. Same
 * warm-ivory/black/tricolour trailer palette and real logo asset as
 * before, just a much smaller, plainer face to suit a pub table.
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

  const fonts: TentFonts = {
    display: await pdf.embedFont(displayBold),
    regular: await pdf.embedFont(bodyRegular),
    bold: await pdf.embedFont(bodyBold),
  };
  const logo = await pdf.embedPng(logoBytes);

  drawInstructionsPage(pdf, fonts);

  for (const table of TABLE_NUMBERS) {
    const page = pdf.addPage([PAGE_W, PAGE_H]);
    page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: BRAND.ivory });

    await drawTentPanel(pdf, page, 0, false, table, fonts, logo);
    await drawTentPanel(pdf, page, PANEL_H, true, table, fonts, logo);
    drawFoldLine(page);
  }

  return pdf.save();
}
