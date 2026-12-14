import Image from "next/image";
import { Download, FileText, Archive } from "lucide-react";
import { TABLE_NUMBERS, generateQrDataUrl, tableMenuUrl } from "@/lib/qr-codes";

export default async function AdminQrCodesPage() {
  const cards = await Promise.all(
    TABLE_NUMBERS.map(async (table) => ({
      table,
      dataUrl: await generateQrDataUrl(table),
      url: tableMenuUrl(table),
    }))
  );

  return (
    <div>
      <h1 className="font-display text-3xl text-char-900">Table QR Codes</h1>
      <p className="mt-1 max-w-2xl text-char-500">
        One QR code per table (01–30) at the Elm Tree Social Club. Each one opens the menu already tagged with that
        table, so the order it leads to is automatically linked to it — no code to type in, nothing for a customer to
        get wrong.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <a
          href="/api/admin/qr-codes/pdf"
          className="flex items-center gap-2 rounded-full bg-fire-600 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:bg-fire-700"
        >
          <FileText className="h-4 w-4" /> Download Print-Ready PDF (30 fold-up table cards)
        </a>
        <a
          href="/api/admin/qr-codes/zip"
          className="flex items-center gap-2 rounded-full bg-char-900/5 px-5 py-2.5 text-sm font-semibold text-char-700 hover:bg-char-900/10"
        >
          <Archive className="h-4 w-4" /> Download All as ZIP (PNGs)
        </a>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {cards.map(({ table, dataUrl, url }) => (
          <div key={table} className="flex flex-col items-center rounded-2xl border border-char-200 bg-cream-50 p-4 text-center">
            <span className="font-display text-lg text-char-900">Table {table}</span>
            <Image src={dataUrl} alt={`QR code for table ${table}`} width={160} height={160} unoptimized className="mt-2 h-32 w-32 rounded-lg border border-char-200 bg-cream-50 p-1" />
            <a
              href={dataUrl}
              download={`piccolo-table-${table}.png`}
              className="mt-3 flex items-center gap-1.5 rounded-full bg-char-900/5 px-3 py-1.5 text-xs font-semibold text-char-600 hover:bg-char-900/10"
            >
              <Download className="h-3 w-3" /> Download
            </a>
            <span className="mt-2 break-all text-[10px] text-char-400">{url}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
